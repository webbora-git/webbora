import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { db } from "../server/db";
import { audit } from "../server/audit";
import { hashPassword, verifyPassword, passwordProblem, newTotpSecret, verifyTotp, totpQr, newRecoveryCodes, sha256 } from "../server/security";
import { currentMember, requireMember, startSession, endSession, revokeMemberSessions, clientIp, newId, who, type MemberDoc, type SessionDoc } from "../server/session";

const email = z.string().trim().toLowerCase().email().max(200);
const MAX_FAILS = 5, LOCK_MIN = 15;

/** For the public site: is someone signed in? Returns nothing but a yes/no and a first name. */
export const dashboardHint = createServerFn({ method: "GET" }).handler(async () => {
  const cur = await currentMember();
  return cur ? { signedIn: true as const, name: cur.me.name.split(" ")[0] ?? "" } : { signedIn: false as const };
});

/** Who is signed in (or null), and whether the first owner still has to be created. */
export const sessionInfo = createServerFn({ method: "GET" }).handler(async () => {
  const d = await db();
  const cur = await currentMember();
  return { me: cur?.me ?? null, needsSetup: !cur && (await d.collection("members").estimatedDocumentCount()) === 0 };
});

export const setupOwner = createServerFn({ method: "POST" })
  .inputValidator(z.object({ name: z.string().trim().min(2).max(80), email, password: z.string().max(200) }))
  .handler(async ({ data }) => {
    const d = await db();
    if ((await d.collection("members").countDocuments()) > 0) throw new Error("The owner account already exists.");
    const bad = passwordProblem(data.password);
    if (bad) throw new Error(bad);
    const id = newId();
    // One atomic claim: a fixed _id can be inserted only once, so two simultaneous requests cannot both become owner.
    const claim = d.collection<{ _id: string }>("meta");
    try { await claim.insertOne({ _id: "first-owner", at: new Date() } as never); }
    catch { throw new Error("The owner account already exists."); }
    try {
    await d.collection<MemberDoc>("members").insertOne({ _id: id, email: data.email, name: data.name, role: "owner", extraCaps: [], passwordHash: hashPassword(data.password), mustChangePassword: false, totp: null, status: "active", clientId: null, createdAt: new Date(), lastSignInAt: new Date(), failedAttempts: 0, lockedUntil: null });
    } catch (e) { await claim.deleteOne({ _id: "first-owner" }); throw e; }
    await audit({ member: { id, name: data.name }, action: "member.owner.created", target: data.email, ip: clientIp() });
    await startSession(id);
    return { ok: true as const };
  });

export const login = createServerFn({ method: "POST" })
  .inputValidator(z.object({ email, password: z.string().max(200), code: z.string().max(20).optional() }))
  .handler(async ({ data }) => {
    const d = await db(), ip = clientIp();
    const col = d.collection<MemberDoc>("members");
    const m = await col.findOne({ email: data.email });
    const fail = async (why: string) => {
      if (m) {
        const n = m.failedAttempts + 1;
        await col.updateOne({ _id: m._id }, { $set: { failedAttempts: n >= MAX_FAILS ? 0 : n, lockedUntil: n >= MAX_FAILS ? new Date(Date.now() + LOCK_MIN * 60e3) : m.lockedUntil } });
      }
      await audit({ member: m ? { id: m._id, name: m.name } : null, action: "auth.signin", target: data.email, result: "failed", ip, detail: why });
      throw new Error("Email, password or code is not right.");
    };
    if (!m || m.status !== "active") return fail("unknown or suspended");
    if (m.lockedUntil && m.lockedUntil > new Date()) { await audit({ member: { id: m._id, name: m.name }, action: "auth.signin", target: data.email, result: "denied", ip, detail: "locked" }); throw new Error(`Too many attempts. Try again in ${LOCK_MIN} minutes.`); }
    if (!verifyPassword(data.password, m.passwordHash)) return fail("password");
    if (m.totp?.enabled) {
      if (!data.code) return { needCode: true as const };
      const code = data.code.trim();
      const rec = m.totp.recovery.indexOf(sha256(code.toLowerCase()));
      if (rec >= 0) { const left = [...m.totp.recovery]; left.splice(rec, 1); await col.updateOne({ _id: m._id }, { $set: { "totp.recovery": left } }); }
      else if (!verifyTotp(m.totp.secret, code)) return fail("code");
    }
    await col.updateOne({ _id: m._id }, { $set: { failedAttempts: 0, lockedUntil: null, lastSignInAt: new Date() } });
    await startSession(m._id);
    await audit({ member: { id: m._id, name: m.name }, action: "auth.signin", target: data.email, ip });
    return { ok: true as const };
  });

export const logout = createServerFn({ method: "POST" }).handler(async () => {
  const cur = await currentMember();
  if (cur) await audit({ member: who(cur), action: "auth.signout", ip: clientIp() });
  await endSession();
  return { ok: true as const };
});

export const reauth = createServerFn({ method: "POST" }).inputValidator(z.object({ password: z.string().max(200) })).handler(async ({ data }) => {
  const cur = await requireMember();
  if (!verifyPassword(data.password, cur.member.passwordHash)) { await audit({ member: who(cur), action: "auth.reauth", result: "failed", ip: clientIp() }); throw new Error("That password is not right."); }
  await (await db()).collection<SessionDoc>("sessions").updateOne({ _id: cur.session._id }, { $set: { recentAuthAt: new Date() } });
  return { ok: true as const };
});

export const changePassword = createServerFn({ method: "POST" })
  .inputValidator(z.object({ current: z.string().max(200), next: z.string().max(200) }))
  .handler(async ({ data }) => {
    const cur = await requireMember(undefined, { allowTempPassword: true });
    if (!verifyPassword(data.current, cur.member.passwordHash)) throw new Error("Your current password is not right.");
    const bad = passwordProblem(data.next);
    if (bad) throw new Error(bad);
    await (await db()).collection<MemberDoc>("members").updateOne({ _id: cur.me.id }, { $set: { passwordHash: hashPassword(data.next), mustChangePassword: false } });
    await revokeMemberSessions(cur.me.id, cur.session._id);
    await audit({ member: who(cur), action: "auth.password.changed", ip: clientIp() });
    return { ok: true as const };
  });

export const start2fa = createServerFn({ method: "POST" }).handler(async () => {
  const cur = await requireMember();
  if (cur.member.totp?.enabled) throw new Error("Two-factor sign-in is already on.");
  const secret = newTotpSecret();
  await (await db()).collection<MemberDoc>("members").updateOne({ _id: cur.me.id }, { $set: { totp: { secret, enabled: false, recovery: [] } } });
  return { secret, ...(await totpQr(secret, cur.me.email)) };
});

export const confirm2fa = createServerFn({ method: "POST" }).inputValidator(z.object({ code: z.string().max(20) })).handler(async ({ data }) => {
  const cur = await requireMember();
  const t = cur.member.totp;
  if (!t || t.enabled) throw new Error("Start the setup first.");
  if (!verifyTotp(t.secret, data.code)) throw new Error("That code is not right. Check the time on your phone and try again.");
  const codes = newRecoveryCodes();
  await (await db()).collection<MemberDoc>("members").updateOne({ _id: cur.me.id }, { $set: { "totp.enabled": true, "totp.recovery": codes.map((c) => sha256(c)) } });
  await audit({ member: who(cur), action: "auth.2fa.enabled", ip: clientIp() });
  return { recoveryCodes: codes };
});

export const mySessions = createServerFn({ method: "GET" }).handler(async () => {
  const cur = await requireMember(undefined, { allowTempPassword: true });
  const rows = await (await db()).collection<SessionDoc>("sessions").find({ memberId: cur.me.id }).sort({ createdAt: -1 }).toArray();
  return rows.map((s) => ({ id: s._id, createdAt: s.createdAt.toISOString(), ip: s.ip, ua: s.ua, current: s._id === cur.session._id }));
});
export const revokeSession = createServerFn({ method: "POST" }).inputValidator(z.object({ id: z.string().max(100) })).handler(async ({ data }) => {
  const cur = await requireMember(undefined, { allowTempPassword: true });
  await (await db()).collection<SessionDoc>("sessions").deleteOne({ _id: data.id, memberId: cur.me.id });
  await audit({ member: who(cur), action: "auth.session.revoked", ip: clientIp() });
  return { ok: true as const };
});

/** Two-factor is encouraged, never forced. "Remind me later" hides the reminder for a week; it comes back until two-factor is on. */
export const snooze2fa = createServerFn({ method: "POST" }).handler(async () => {
  const cur = await requireMember();
  if (cur.member.totp?.enabled) return { ok: true as const };
  await (await db()).collection<MemberDoc>("members").updateOne({ _id: cur.me.id }, { $set: { twoFaRemindAt: new Date(Date.now() + 7 * 864e5) } });
  await audit({ member: who(cur), action: "auth.2fa.snoozed", ip: clientIp() });
  return { ok: true as const };
});
