import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { db } from "../server/db";
import { audit } from "../server/audit";
import { hashPassword, tempPassword } from "../server/security";
import { clientFor, logActivity, type ClientDoc } from "../server/records";
import { clientIp, newId, requireMember, who, allRoles, type MemberDoc } from "../server/session";

const RECENT_MIN = 30;

/** Everything about who is on a client: the team looking after it and the people who can sign in for the client. */
export const clientPeople = createServerFn({ method: "GET" }).inputValidator(z.object({ clientId: z.string().min(1).max(60) })).handler(async ({ data }) => {
  const cur = await requireMember("clients.view");
  const c = await clientFor(cur, data.clientId);
  const d = await db(), col = d.collection<MemberDoc>("members");
  const [team, logins, roles] = await Promise.all([
    c.assignedTo?.length ? col.find({ _id: { $in: c.assignedTo } }).toArray() : [],
    col.find({ clientId: c._id }).sort({ createdAt: 1 }).toArray(),
    allRoles(),
  ]);
  const rn = new Map(roles.map((r) => [r.key, r.name]));
  return {
    team: team.map((m) => ({ id: m._id, name: m.name, role: rn.get(m.role) ?? m.role, email: cur.caps.has("team.view") ? m.email : "" })),
    logins: logins.map((m) => ({ id: m._id, name: m.name, email: m.email, role: m.role, roleName: rn.get(m.role) ?? m.role, status: m.status, lastSignInAt: m.lastSignInAt?.toISOString() ?? null, waitingFirstSignIn: !m.lastSignInAt, twoFactor: !!m.totp?.enabled })),
    canInvite: cur.caps.has("team.manage"),
  };
});

/** Invite someone from the client's side. They get a one-time password and must change it at first sign-in. */
export const inviteClient = createServerFn({ method: "POST" })
  .inputValidator(z.object({ clientId: z.string().min(1).max(60), name: z.string().trim().min(2).max(80), email: z.string().trim().toLowerCase().email().max(200), role: z.enum(["client_owner", "client_billing", "client_viewer"]) }))
  .handler(async ({ data }) => {
    const cur = await requireMember("team.manage");
    if (Date.now() - cur.session.recentAuthAt.getTime() > RECENT_MIN * 60e3) throw new Error("REAUTH");
    const c = await clientFor(cur, data.clientId);
    const d = await db();
    if (await d.collection<MemberDoc>("members").findOne({ email: data.email })) throw new Error("Someone already has a sign-in with that email.");
    const pw = tempPassword(), id = newId();
    await d.collection<MemberDoc>("members").insertOne({ _id: id, email: data.email, name: data.name, role: data.role, extraCaps: [], passwordHash: hashPassword(pw), mustChangePassword: true, totp: null, status: "active", clientId: c._id, createdAt: new Date(), lastSignInAt: null, failedAttempts: 0, lockedUntil: null } as MemberDoc);
    await audit({ member: who(cur), action: "member.created", target: `${data.email} as ${data.role}`, detail: `invited for ${(c as ClientDoc).name}`, ip: clientIp() });
    await logActivity(cur, c._id, "client", `${data.name} invited to sign in`);
    return { id, tempPassword: pw };
  });
