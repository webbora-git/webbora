import { randomUUID } from "node:crypto";
import { getCookie, setCookie, deleteCookie, getRequestHeader, getRequestIP } from "@tanstack/react-start/server";
import { db } from "./db";
import { newToken, sha256 } from "./security";
import { audit } from "./audit";
import { BUILTIN_ROLES, resolveCapabilities, roleByKey, type Capability, type RoleDef } from "../lib/capabilities";

export type MemberDoc = { _id: string; email: string; name: string; role: string; extraCaps: string[]; passwordHash: string; mustChangePassword: boolean; twoFaRemindAt?: Date | null; routing?: { channels: string[] | null; clients: string[] | null } | null; totp: { secret: string; enabled: boolean; recovery: string[] } | null; status: "active" | "suspended"; clientId: string | null; createdAt: Date; lastSignInAt: Date | null; failedAttempts: number; lockedUntil: Date | null };
export type SessionDoc = { _id: string; memberId: string; createdAt: Date; expiresAt: Date; ip: string; ua: string; recentAuthAt: Date };
export type Me = { id: string; email: string; name: string; role: string; roleName: string; scope: string; caps: Capability[]; needs2fa: boolean; twoFactor: boolean; mustChangePassword: boolean; remind2fa: boolean };

const COOKIE = "studio_session";
const HINT = "studio_in";
export const SESSION_HOURS = 12;
export const clientIp = () => { try { return getRequestIP({ xForwardedFor: true }) ?? ""; } catch { return ""; } };

export async function customRoles(): Promise<RoleDef[]> {
  const d = await db();
  return (await d.collection<RoleDef & { _id: string }>("roles").find({}).toArray()).map((r) => ({ key: r.key, name: r.name, summary: r.summary, scope: r.scope, require2fa: r.require2fa, capabilities: r.capabilities, builtin: false }));
}
export async function allRoles() { return [...BUILTIN_ROLES, ...(await customRoles())]; }

export async function startSession(memberId: string) {
  const d = await db();
  const token = newToken();
  const now = new Date();
  await d.collection<SessionDoc>("sessions").insertOne({ _id: sha256(token), memberId, createdAt: now, expiresAt: new Date(now.getTime() + SESSION_HOURS * 3600e3), ip: clientIp(), ua: (getRequestHeader("user-agent") ?? "").slice(0, 200), recentAuthAt: now });
  setCookie(COOKIE, token, { httpOnly: true, secure: process.env["NODE_ENV"] === "production", sameSite: "lax", path: "/", maxAge: SESSION_HOURS * 3600 });
  // A readable marker with no secret in it: lets the public site know to ask whether to show a Dashboard button.
  setCookie(HINT, "1", { httpOnly: false, secure: process.env["NODE_ENV"] === "production", sameSite: "lax", path: "/", maxAge: SESSION_HOURS * 3600 });
}
export async function endSession() {
  const t = getCookie(COOKIE);
  if (t) (await db()).collection<SessionDoc>("sessions").deleteOne({ _id: sha256(t) }).catch(() => undefined);
  deleteCookie(COOKIE, { path: "/" });
  deleteCookie(HINT, { path: "/" });
}
export async function revokeMemberSessions(memberId: string, except?: string) {
  const d = await db();
  await d.collection<SessionDoc>("sessions").deleteMany(except ? { memberId, _id: { $ne: except } } : { memberId });
}

/** The signed-in member with their resolved capabilities, or null. */
export async function currentMember() {
  const t = getCookie(COOKIE);
  if (!t) return null;
  const d = await db();
  const s = await d.collection<SessionDoc>("sessions").findOne({ _id: sha256(t) });
  if (!s || s.expiresAt < new Date()) return null;
  const m = await d.collection<MemberDoc>("members").findOne({ _id: s.memberId });
  if (!m || m.status !== "active") return null;
  const role = roleByKey(m.role, await customRoles());
  const caps = resolveCapabilities(role, m.extraCaps);
  const me: Me = { id: m._id, email: m.email, name: m.name, role: m.role, roleName: role?.name ?? m.role, scope: role?.scope ?? "own", caps: [...caps], needs2fa: !!role?.require2fa && !m.totp?.enabled, twoFactor: !!m.totp?.enabled, mustChangePassword: m.mustChangePassword, remind2fa: !m.totp?.enabled && (!m.twoFaRemindAt || m.twoFaRemindAt <= new Date()) };
  return { me, member: m, session: s, caps, role };
}

/** Every server function calls this with the capability it needs. No capability, no data. */
export async function requireMember(cap?: Capability | Capability[], opts?: { allowTempPassword?: boolean }) {
  const cur = await currentMember();
  if (!cur) throw new Error("Please sign in.");
  // A temporary password only gets you as far as choosing your own. Enforced here, not just in the router,
  // so a direct server-function request cannot skip the change.
  if (cur.member.mustChangePassword && !opts?.allowTempPassword) throw new Error("Choose your own password first.");
  if (cap) {
    const need = Array.isArray(cap) ? cap : [cap];
    if (!need.every((c) => cur.caps.has(c))) {
      await audit({ member: { id: cur.me.id, name: cur.me.name }, action: "access.denied", target: need.join(","), result: "denied", ip: clientIp() });
      throw new Error("You do not have permission to do this.");
    }
  }
  return cur;
}
export const who = (c: { me: Me }) => ({ id: c.me.id, name: c.me.name });
export const newId = () => randomUUID();
