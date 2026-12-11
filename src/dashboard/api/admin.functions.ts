import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { db } from "../server/db";
import { audit, listAudit } from "../server/audit";
import { hashPassword, tempPassword } from "../server/security";
import { allRoles, clientIp, newId, requireMember, revokeMemberSessions, who, type MemberDoc } from "../server/session";
import { ALL_CAPABILITIES, isCapability, type Capability, type RoleDef } from "../lib/capabilities";

const RECENT_MIN = 30;
/** Sensitive actions need a sign-in within the last 30 minutes. */
function needRecent(cur: Awaited<ReturnType<typeof requireMember>>) {
  if (Date.now() - cur.session.recentAuthAt.getTime() > RECENT_MIN * 60e3) throw new Error("REAUTH");
}
const ownerOnly = (cur: Awaited<ReturnType<typeof requireMember>>) => cur.me.role === "owner";

const publicMember = (m: MemberDoc, names: Map<string, string>) => ({ id: m._id, email: m.email, name: m.name, role: m.role, roleName: names.get(m.role) ?? m.role, extraCaps: m.extraCaps, status: m.status, twoFactor: !!m.totp?.enabled, lastSignInAt: m.lastSignInAt?.toISOString() ?? null, routing: m.routing ?? null, createdAt: m.createdAt.toISOString() });

export const listMembers = createServerFn({ method: "GET" }).handler(async () => {
  const cur = await requireMember("team.view");
  const d = await db();
  const roles = await allRoles();
  const names = new Map(roles.map((r) => [r.key, r.name]));
  const rows = await d.collection<MemberDoc>("members").find({}).sort({ createdAt: 1 }).toArray();
  const cl = cur.caps.has("team.manage") ? await d.collection<{ _id: string; name: string }>("clients").find({}, { projection: { name: 1 } }).sort({ name: 1 }).toArray() : [];
  const cn = new Map(cl.map((c) => [c._id, c.name]));
  return { members: rows.map((m) => ({ ...publicMember(m, names), clientName: m.clientId ? cn.get(m.clientId) ?? "" : "" })), roles: roles.map((r) => ({ key: r.key, name: r.name })), clients: cl.map((c) => ({ id: c._id, name: c.name })) };
});

export const createMember = createServerFn({ method: "POST" })
  .inputValidator(z.object({ name: z.string().trim().min(2).max(80), email: z.string().trim().toLowerCase().email().max(200), role: z.string().max(60), clientId: z.string().max(60).optional(), channels: z.array(z.enum(["support", "business", "finance"])).nullable().optional(), onlyClients: z.array(z.string().max(60)).max(500).nullable().optional() }))
  .handler(async ({ data }) => {
    const cur = await requireMember("team.manage"); needRecent(cur);
    const roles = await allRoles();
    if (!roles.some((r) => r.key === data.role)) throw new Error("That role does not exist.");
    if (data.role === "owner" && !ownerOnly(cur)) throw new Error("Only the owner can add another owner.");
    const d = await db();
    const isClient = data.role.startsWith("client_");
    if (isClient && !(data.clientId && (await d.collection("clients").findOne({ _id: data.clientId } as never)))) throw new Error("Choose the client this person belongs to.");
    if (await d.collection("members").findOne({ email: data.email })) throw new Error("A member with that email already exists.");
    const pw = tempPassword(), id = newId();
    await d.collection<MemberDoc>("members").insertOne({ _id: id, email: data.email, name: data.name, role: data.role, extraCaps: [], passwordHash: hashPassword(pw), mustChangePassword: true, totp: null, status: "active", clientId: isClient ? data.clientId! : null, createdAt: new Date(), lastSignInAt: null, failedAttempts: 0, lockedUntil: null, ...(!isClient && cur.caps.has("messages.route") && (data.channels || data.onlyClients?.length) ? { routing: { channels: data.channels ?? null, clients: data.onlyClients?.length ? data.onlyClients : null } } : {}) });
    await audit({ member: who(cur), action: "member.created", target: `${data.email} as ${data.role}`, ip: clientIp() });
    return { id, tempPassword: pw };
  });

export const updateMember = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: z.string().max(60), role: z.string().max(60).optional(), extraCaps: z.array(z.string().max(60)).max(60).optional(), status: z.enum(["active", "suspended"]).optional() }))
  .handler(async ({ data }) => {
    const cur = await requireMember("team.manage"); needRecent(cur);
    const d = await db(), col = d.collection<MemberDoc>("members");
    const t = await col.findOne({ _id: data.id });
    if (!t) throw new Error("Member not found.");
    if (t._id === cur.me.id) throw new Error("You cannot change your own role, access or status.");
    if (t.role === "owner" && !ownerOnly(cur)) throw new Error("Only the owner can change an owner.");
    const set: Partial<MemberDoc> = {}; const notes: string[] = [];
    if (data.role !== undefined && data.role !== t.role) {
      if (!(await allRoles()).some((r) => r.key === data.role)) throw new Error("That role does not exist.");
      if (data.role === "owner" && !cur.caps.has("ownership.transfer")) throw new Error("Only the owner can make someone an owner.");
      if (data.role.startsWith("client_") !== t.role.startsWith("client_")) throw new Error("Staff and client sign-ins cannot be switched into each other. Create a new sign-in instead.");
      set.role = data.role; notes.push(`role ${t.role} to ${data.role}`);
    }
    if (data.extraCaps) {
      const caps = data.extraCaps.filter(isCapability);
      if (!ownerOnly(cur) && caps.some((c) => !cur.caps.has(c))) throw new Error("You can only grant capabilities you hold yourself.");
      set.extraCaps = caps; notes.push(`extra capabilities ${caps.length}`);
    }
    if (data.status && data.status !== t.status) { set.status = data.status; notes.push(data.status); }
    if (!notes.length) return { ok: true as const };
    await col.updateOne({ _id: t._id }, { $set: set });
    if (set.status === "suspended" || set.role) await revokeMemberSessions(t._id);
    await audit({ member: who(cur), action: "member.updated", target: t.email, detail: notes.join("; "), ip: clientIp() });
    return { ok: true as const };
  });

export const resetMember = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: z.string().max(60), resetTwoFactor: z.boolean().default(false) }))
  .handler(async ({ data }) => {
    const cur = await requireMember("team.manage"); needRecent(cur);
    const col = (await db()).collection<MemberDoc>("members");
    const t = await col.findOne({ _id: data.id });
    if (!t) throw new Error("Member not found.");
    if (t._id === cur.me.id) throw new Error("Change your own password in Security.");
    if (t.role === "owner" && !ownerOnly(cur)) throw new Error("Only the owner can reset an owner.");
    const pw = tempPassword();
    await col.updateOne({ _id: t._id }, { $set: { passwordHash: hashPassword(pw), mustChangePassword: true, failedAttempts: 0, lockedUntil: null, ...(data.resetTwoFactor ? { totp: null } : {}) } });
    await revokeMemberSessions(t._id);
    await audit({ member: who(cur), action: "member.reset", target: t.email, detail: data.resetTwoFactor ? "password and two-factor" : "password", ip: clientIp() });
    return { tempPassword: pw };
  });

export const listRoles = createServerFn({ method: "GET" }).handler(async () => {
  await requireMember();
  const roles = await allRoles();
  const counts = await (await db()).collection<MemberDoc>("members").aggregate<{ _id: string; n: number }>([{ $group: { _id: "$role", n: { $sum: 1 } } }]).toArray();
  const n = new Map(counts.map((c) => [c._id, c.n]));
  return roles.map((r) => ({ ...r, members: n.get(r.key) ?? 0 }));
});

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 40);
export const saveRole = createServerFn({ method: "POST" })
  .inputValidator(z.object({ key: z.string().max(60).optional(), name: z.string().trim().min(2).max(60), summary: z.string().trim().max(160), scope: z.enum(["everything", "assigned", "own"]), require2fa: z.boolean(), capabilities: z.array(z.string()).max(60) }))
  .handler(async ({ data }) => {
    const cur = await requireMember("roles.manage"); needRecent(cur);
    const caps = data.capabilities.filter(isCapability) as Capability[];
    if (!ownerOnly(cur) && caps.some((c) => !cur.caps.has(c))) throw new Error("You can only put capabilities you hold yourself into a role.");
    const col = (await db()).collection<RoleDef & { _id: string }>("roles");
    const key = data.key ?? slug(data.name);
    if (!key || (await allRoles()).some((r) => r.key === key && r.builtin)) throw new Error("Pick a different name; that one belongs to a built-in role.");
    if (!data.key && (await col.findOne({ key }))) throw new Error("A role with that name already exists.");
    const doc = { key, name: data.name, summary: data.summary, scope: data.scope, require2fa: data.require2fa, capabilities: caps, builtin: false };
    await col.updateOne({ key }, { $set: doc, $setOnInsert: { _id: newId() } }, { upsert: true });
    await audit({ member: who(cur), action: data.key ? "role.updated" : "role.created", target: data.name, detail: `${caps.length} capabilities`, ip: clientIp() });
    return { key };
  });
export const deleteRole = createServerFn({ method: "POST" }).inputValidator(z.object({ key: z.string().max(60) })).handler(async ({ data }) => {
  const cur = await requireMember("roles.manage"); needRecent(cur);
  const d = await db();
  if (await d.collection("members").findOne({ role: data.key })) throw new Error("Move the members off this role first.");
  const r = await d.collection("roles").deleteOne({ key: data.key });
  if (!r.deletedCount) throw new Error("Only custom roles can be deleted.");
  await audit({ member: who(cur), action: "role.deleted", target: data.key, ip: clientIp() });
  return { ok: true as const };
});

export const auditLog = createServerFn({ method: "GET" })
  .inputValidator(z.object({ before: z.string().optional(), action: z.string().max(60).optional(), memberId: z.string().max(60).optional() }))
  .handler(async ({ data }) => { await requireMember("audit.view"); return listAudit({ ...data, limit: 40 }); });

export type Settings = { orgName: string; currency: string; reminderOffsets: number[] };
const DEFAULTS: Settings = { orgName: "Webbora", currency: "KES", reminderOffsets: [90, 30, 7, 1] };
export const getSettings = createServerFn({ method: "GET" }).handler(async () => {
  await requireMember();
  const s = await (await db()).collection<Settings & { _id: string }>("settings").findOne({ _id: "main" });
  return { ...DEFAULTS, ...(s ?? {}) } as Settings;
});
export const saveSettings = createServerFn({ method: "POST" })
  .inputValidator(z.object({ orgName: z.string().trim().min(1).max(80), currency: z.string().trim().toUpperCase().length(3), reminderOffsets: z.array(z.number().int().min(1).max(365)).min(1).max(8) }))
  .handler(async ({ data }) => {
    const cur = await requireMember("settings.manage"); needRecent(cur);
    const offsets = [...new Set(data.reminderOffsets)].sort((a, b) => b - a);
    await (await db()).collection("settings").updateOne({ _id: "main" } as never, { $set: { ...data, reminderOffsets: offsets } }, { upsert: true });
    await audit({ member: who(cur), action: "settings.updated", detail: `reminders at ${offsets.join(", ")} days`, ip: clientIp() });
    return { ok: true as const };
  });

export const overview = createServerFn({ method: "GET" }).handler(async () => {
  const cur = await requireMember();
  const d = await db();
  const [members, sessions] = await Promise.all([d.collection("members").countDocuments({ status: "active" }), d.collection("sessions").countDocuments({ expiresAt: { $gt: new Date() } })]);
  const recent = cur.caps.has("audit.view") ? (await listAudit({ limit: 8 })).rows : [];
  return { members, sessions, recent, capabilityCount: ALL_CAPABILITIES.length };
});
