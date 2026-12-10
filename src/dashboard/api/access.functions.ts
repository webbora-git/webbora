import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { db } from "../server/db";
import { audit } from "../server/audit";
import { clientIp, newId, requireMember, who } from "../server/session";
import { clientFor, logActivity } from "../server/records";

/** The access registry says where a login lives and who holds it. It never stores a password or key. */
export const ACCESS_KINDS = { hosting: "Hosting", domain: "Domain registrar", email: "Email", cms: "Site admin", database: "Database", analytics: "Analytics", social: "Social media", payments: "Payments", other: "Other" } as const;
type Kind = keyof typeof ACCESS_KINDS;
export type AccessDoc = { _id: string; clientId: string; kind: Kind; label: string; url: string; account: string; whereKept: string; holder: string; note: string; archived: boolean; byName: string; createdAt: Date; updatedAt: Date };

const id = z.string().min(1).max(60);
const text = (n: number) => z.string().trim().max(n).refine((v) => !/(pass(word|code)?|pwd|secret|token|api[ _-]?key|pin)\s*(is|=|:)/i.test(v), "Do not type passwords or keys here. Say where they are kept instead.");
const shape = z.object({ clientId: id, kind: z.enum(Object.keys(ACCESS_KINDS) as [Kind, ...Kind[]]), label: text(100).pipe(z.string().min(2)), url: text(200), account: text(120), whereKept: text(200).pipe(z.string().min(2, "Say where the password is kept, for example the team password manager.")), holder: text(100), note: text(400) });

export const listAccess = createServerFn({ method: "GET" }).inputValidator(z.object({ clientId: id })).handler(async ({ data }) => {
  const cur = await requireMember("credentials.reference.view");
  await clientFor(cur, data.clientId);
  const rows = await (await db()).collection<AccessDoc>("access_refs").find({ clientId: data.clientId }).sort({ archived: 1, kind: 1, label: 1 }).toArray();
  return { items: rows.map((r) => ({ id: r._id, kind: r.kind, kindLabel: ACCESS_KINDS[r.kind], label: r.label, url: r.url, account: r.account, whereKept: r.whereKept, holder: r.holder, note: r.note, archived: r.archived, byName: r.byName, updatedAt: r.updatedAt.toISOString() })), canEdit: cur.caps.has("credentials.reference.edit") };
});

export const saveAccess = createServerFn({ method: "POST" }).inputValidator(shape.extend({ id: id.optional() })).handler(async ({ data }) => {
  const cur = await requireMember("credentials.reference.edit");
  const c = await clientFor(cur, data.clientId), col = (await db()).collection<AccessDoc>("access_refs"), now = new Date();
  const { id: rid, ...f } = data;
  if (rid) {
    const r = await col.updateOne({ _id: rid, clientId: c._id }, { $set: { ...f, updatedAt: now } });
    if (!r.matchedCount) throw new Error("Entry not found.");
  } else await col.insertOne({ _id: newId(), ...f, archived: false, byName: cur.me.name, createdAt: now, updatedAt: now });
  await audit({ member: who(cur), action: rid ? "access.updated" : "access.added", target: `${f.label} for ${c.name}`, detail: ACCESS_KINDS[f.kind], ip: clientIp() });
  await logActivity(cur, c._id, "access", `Access reference ${rid ? "updated" : "added"}: ${f.label}`);
  return { ok: true as const };
});

/** Entries are archived, not deleted, so there is always a record of what existed. */
export const archiveAccess = createServerFn({ method: "POST" }).inputValidator(z.object({ id, archived: z.boolean() })).handler(async ({ data }) => {
  const cur = await requireMember("credentials.reference.edit");
  const col = (await db()).collection<AccessDoc>("access_refs"), r = await col.findOne({ _id: data.id });
  if (!r) throw new Error("Entry not found.");
  const c = await clientFor(cur, r.clientId);
  await col.updateOne({ _id: r._id }, { $set: { archived: data.archived, updatedAt: new Date() } });
  await audit({ member: who(cur), action: data.archived ? "access.archived" : "access.restored", target: `${r.label} for ${c.name}`, ip: clientIp() });
  return { ok: true as const };
});
