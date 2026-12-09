import { randomUUID } from "node:crypto";
import { db } from "./db";

export type AuditEntry = { _id: string; at: Date; memberId: string | null; memberName: string; action: string; target: string; result: "ok" | "denied" | "failed"; ip: string; detail: string };

/** Append-only: this file offers write and read, never update or delete. */
export async function audit(e: { member?: { id: string; name: string } | null; action: string; target?: string; result?: AuditEntry["result"]; ip?: string; detail?: string }) {
  const d = await db();
  await d.collection<AuditEntry>("audit").insertOne({ _id: randomUUID(), at: new Date(), memberId: e.member?.id ?? null, memberName: e.member?.name ?? "Not signed in", action: e.action, target: e.target ?? "", result: e.result ?? "ok", ip: e.ip ?? "", detail: e.detail ?? "" });
}
export async function listAudit(q: { before?: string | undefined; action?: string | undefined; memberId?: string | undefined; limit: number }) {
  const d = await db();
  const f: Record<string, unknown> = {};
  if (q.before) f["at"] = { $lt: new Date(q.before) };
  if (q.action) f["action"] = { $regex: `^${q.action.replace(/[^\w.]/g, "")}` };
  if (q.memberId) f["memberId"] = q.memberId;
  const rows = await d.collection<AuditEntry>("audit").find(f).sort({ at: -1 }).limit(q.limit + 1).toArray();
  const more = rows.length > q.limit;
  return { rows: rows.slice(0, q.limit).map((r) => ({ ...r, at: r.at.toISOString() })), next: more ? rows[q.limit - 1]!.at.toISOString() : null };
}
