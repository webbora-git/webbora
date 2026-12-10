import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { db } from "../server/db";
import { audit } from "../server/audit";
import { clientIp, newId, requireMember, who } from "../server/session";
import { verifyPassword } from "../server/security";
import type { ContractDoc } from "../server/contracts";

/** Deleting a record is a three-step sequence: ask, type the record's name, then confirm with your password. Each step is logged. */
type Req = { _id: string; kind: "contract"; recordId: string; name: string; byId: string; at: Date; expiresAt: Date; named: boolean };
const WINDOW_MIN = 10;
const id = z.string().min(1).max(60);

async function find(kind: "contract", recordId: string) {
  const c = await (await db()).collection<ContractDoc>("contracts").findOne({ _id: recordId });
  if (!c) throw new Error("Record not found.");
  return { name: c.title, label: kind };
}

export const requestDelete = createServerFn({ method: "POST" }).inputValidator(z.object({ kind: z.literal("contract"), recordId: id })).handler(async ({ data }) => {
  const cur = await requireMember("records.delete");
  const rec = await find(data.kind, data.recordId), d = await db(), now = new Date();
  const _id = newId();
  await d.collection<Req>("delete_requests").insertOne({ _id, kind: data.kind, recordId: data.recordId, name: rec.name, byId: cur.me.id, at: now, expiresAt: new Date(now.getTime() + WINDOW_MIN * 60e3), named: false });
  await audit({ member: who(cur), action: "delete.requested", target: rec.name, detail: data.kind, ip: clientIp() });
  return { requestId: _id, name: rec.name, minutes: WINDOW_MIN };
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
  await col.deleteOne({ _id: r._id });
  const res = await d.collection<ContractDoc>("contracts").deleteOne({ _id: r.recordId });
  if (!res.deletedCount) throw new Error("Record not found.");
  await audit({ member: who(cur), action: "record.deleted", target: r.name, detail: r.kind, ip: clientIp() });
  return { ok: true as const };
});
