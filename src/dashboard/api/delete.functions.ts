import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { db } from "../server/db";
import { audit } from "../server/audit";
import { clientIp, newId, requireMember, who } from "../server/session";
import { verifyPassword } from "../server/security";
import type { ContractDoc } from "../server/contracts";
import type { InvoiceDoc } from "../server/billing";
import type { ClientDoc } from "../server/records";
import { visibleClientIds } from "../server/records";

/** Deleting a record is a three-step sequence: ask, type the record's name, then confirm with your password. Each step is logged. */
type Kind = "contract" | "client" | "invoice";
type Req = { _id: string; kind: Kind; recordId: string; name: string; byId: string; at: Date; expiresAt: Date; named: boolean };
const WINDOW_MIN = 10;
const id = z.string().min(1).max(60);

const CLIENT_OWNED = ["sites", "contacts", "notes", "activity", "renewals", "access_refs", "maintenance", "files", "projects"];

/** What may be deleted. Issued and void invoices, payments and signed contracts are kept for good, so a client who has any of them cannot be deleted. */
async function find(kind: Kind, recordId: string): Promise<{ name: string; clientId: string }> {
  const d = await db();
  if (kind === "contract") { const c = await d.collection<ContractDoc>("contracts").findOne({ _id: recordId }); if (!c) throw new Error("Record not found."); return { name: c.title, clientId: c.clientId }; }
  if (kind === "invoice") {
    const i = await d.collection<InvoiceDoc>("invoices").findOne({ _id: recordId });
    if (!i) throw new Error("Record not found.");
    if (i.status !== "draft") throw new Error("Only a draft invoice can be deleted. Issued invoices are kept; void them instead.");
    return { name: `Draft invoice ${i.dueOn} ${(i.total / 100).toFixed(2)}`, clientId: i.clientId };
  }
  const c = await d.collection<ClientDoc>("clients").findOne({ _id: recordId });
  if (!c) throw new Error("Record not found.");
  const [members, kept, pays, contracts] = await Promise.all([
    d.collection("members").countDocuments({ clientId: recordId }),
    d.collection<InvoiceDoc>("invoices").countDocuments({ clientId: recordId, status: { $ne: "draft" } }),
    d.collection("payments").countDocuments({ clientId: recordId }),
    d.collection<ContractDoc>("contracts").countDocuments({ clientId: recordId, status: { $ne: "draft" } }),
  ]);
  if (members) throw new Error("This client still has sign-ins. Disable them first, or set the client to paused instead.");
  if (kept || pays || contracts) throw new Error("This client has issued invoices, payments or sent contracts, which are kept for good. Set the client to paused instead.");
  return { name: c.name, clientId: c._id };
}

/** Removes the record and, for a client, everything that belonged only to it. */
async function remove(kind: Kind, recordId: string) {
  const d = await db();
  if (kind === "contract") return (await d.collection<ContractDoc>("contracts").deleteOne({ _id: recordId })).deletedCount;
  if (kind === "invoice") return (await d.collection<InvoiceDoc>("invoices").deleteOne({ _id: recordId, status: "draft" })).deletedCount;
  const n = (await d.collection<ClientDoc>("clients").deleteOne({ _id: recordId })).deletedCount;
  if (n) {
    for (const c of CLIENT_OWNED) await d.collection(c).deleteMany({ clientId: recordId });
    await d.collection<InvoiceDoc>("invoices").deleteMany({ clientId: recordId, status: "draft" });
    await d.collection<ContractDoc>("contracts").deleteMany({ clientId: recordId, status: "draft" });
  }
  return n;
}

export const requestDelete = createServerFn({ method: "POST" }).inputValidator(z.object({ kind: z.enum(["contract", "client", "invoice"]), recordId: id })).handler(async ({ data }) => {
  const cur = await requireMember("records.delete");
  const { name, clientId } = await find(data.kind, data.recordId), d = await db(), now = new Date();
  const ids = await visibleClientIds(cur);
  if (ids && !ids.includes(clientId)) throw new Error("Record not found.");
  const _id = newId();
  await d.collection<Req>("delete_requests").insertOne({ _id, kind: data.kind, recordId: data.recordId, name, byId: cur.me.id, at: now, expiresAt: new Date(now.getTime() + WINDOW_MIN * 60e3), named: false });
  await audit({ member: who(cur), action: "delete.requested", target: name, detail: data.kind, ip: clientIp() });
  return { requestId: _id, name, minutes: WINDOW_MIN };
});

export const nameDelete = createServerFn({ method: "POST" }).inputValidator(z.object({ requestId: id, typed: z.string().max(200) })).handler(async ({ data }) => {
  const cur = await requireMember("records.delete");
  const col = (await db()).collection<Req>("delete_requests"), r = await col.findOne({ _id: data.requestId, byId: cur.me.id });
  if (!r || r.expiresAt < new Date()) throw new Error("This request has expired. Start again.");
  if (data.typed.trim() !== r.name) throw new Error("That is not the exact name of the record.");
  await col.updateOne({ _id: r._id }, { $set: { named: true } });
  await audit({ member: who(cur), action: "delete.named", target: r.name, detail: "", ip: clientIp() });
  return { ok: true as const };
});

export const confirmDelete = createServerFn({ method: "POST" }).inputValidator(z.object({ requestId: id, password: z.string().min(1).max(200) })).handler(async ({ data }) => {
  const cur = await requireMember("records.delete");
  const d = await db(), col = d.collection<Req>("delete_requests"), r = await col.findOne({ _id: data.requestId, byId: cur.me.id });
  if (!r || r.expiresAt < new Date()) throw new Error("This request has expired. Start again.");
  if (!r.named) throw new Error("Type the record's name first.");
  if (!verifyPassword(data.password, cur.member.passwordHash)) { await audit({ member: who(cur), action: "delete.confirm", target: r.name, result: "failed", ip: clientIp() }); throw new Error("That password is not right."); }
  await find(r.kind, r.recordId);
  await col.deleteOne({ _id: r._id });
  if (!(await remove(r.kind, r.recordId))) throw new Error("Record not found.");
  await audit({ member: who(cur), action: "record.deleted", target: r.name, detail: r.kind, ip: clientIp() });
  return { ok: true as const };
});
