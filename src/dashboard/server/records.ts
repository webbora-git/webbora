import type { Filter } from "mongodb";
import { db } from "./db";
import { newId, type requireMember } from "./session";

type Cur = Awaited<ReturnType<typeof requireMember>>;
export type ClientDoc = { _id: string; name: string; kind: "company" | "individual"; status: "lead" | "active" | "paused" | "closed"; email: string; phone: string; address: string; website: string; regNo?: string; kraPin?: string; industry?: string; assignedTo: string[]; createdBy: string; createdAt: Date; updatedAt: Date };
export type ContactDoc = { _id: string; clientId: string; name: string; role: string; email: string; phone: string; morePhones?: string[]; moreEmails?: string[]; primary: boolean; archived: boolean; createdAt: Date };
export type ProjectDoc = { _id: string; clientId: string; name: string; status: "planned" | "active" | "on_hold" | "done"; summary: string; startsOn: string; dueOn: string; createdAt: Date; updatedAt: Date };
export type SiteDoc = { _id: string; clientId: string; projectId: string | null; name: string; url: string; status: "building" | "live" | "paused" | "retired"; stack: string; createdAt: Date; updatedAt: Date };
export type NoteDoc = { _id: string; clientId: string; projectId: string | null; text: string; authorId: string; authorName: string; at: Date };
export type FileDoc = { _id: string; clientId: string; projectId: string | null; name: string; type: string; size: number; data: Buffer; byId: string; byName: string; at: Date; shared?: boolean };
export type ActivityDoc = { _id: string; clientId: string; at: Date; byId: string; byName: string; kind: string; text: string };

/** Which clients this member may see: everything, only those assigned to them, or only ones they made or are assigned. */
export function clientScope(cur: Cur): Filter<ClientDoc> {
  if (cur.role?.scope === "everything") return {};
  const id = cur.me.id;
  if (cur.role?.scope === "assigned") return { assignedTo: id };
  return { $or: [{ assignedTo: id }, { createdBy: id }] };
}
export async function visibleClientIds(cur: Cur): Promise<string[] | null> {
  if (cur.role?.scope === "everything") return null;
  const rows = await (await db()).collection<ClientDoc>("clients").find(clientScope(cur), { projection: { _id: 1 } }).toArray();
  return rows.map((r) => r._id);
}
/** Throws the same message whether the client is missing or hidden, so ids cannot be probed. */
export async function clientFor(cur: Cur, id: string) {
  const c = await (await db()).collection<ClientDoc>("clients").findOne({ _id: id, ...clientScope(cur) });
  if (!c) throw new Error("Client not found.");
  return c;
}
export async function logActivity(cur: Cur, clientId: string, kind: string, text: string) {
  await (await db()).collection<ActivityDoc>("activity").insertOne({ _id: newId(), clientId, at: new Date(), byId: cur.me.id, byName: cur.me.name, kind, text: text.slice(0, 300) });
  await (await db()).collection<ClientDoc>("clients").updateOne({ _id: clientId }, { $set: { updatedAt: new Date() } });
}
export const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
export function normaliseUrl(u: string) {
  const t = u.trim();
  if (!t) return "";
  const full = /^https?:\/\//i.test(t) ? t : `https://${t}`;
  let url: URL;
  try { url = new URL(full); } catch { throw new Error("That web address does not look right."); }
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(url.hostname)) throw new Error("That web address does not look right.");
  return url.origin + (url.pathname === "/" ? "" : url.pathname);
}
export const MAX_FILE = 3 * 1024 * 1024;
export const ALLOWED_FILE = /^(application\/pdf|image\/(png|jpeg|webp|gif)|text\/plain|text\/csv|application\/zip|application\/vnd\.openxmlformats-officedocument\.[\w.]+|application\/msword|application\/vnd\.ms-excel)$/;
