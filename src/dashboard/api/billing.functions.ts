import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { db } from "../server/db";
import { audit } from "../server/audit";
import { clientIp, requireMember, who } from "../server/session";
import { clientFor, logActivity, visibleClientIds, escapeRe, type ClientDoc } from "../server/records";
import { newPaymentId, nextInvoiceNumber, paymentsFor, type InvoiceDoc, type PaymentDoc } from "../server/billing";
import { METHODS, formatKes, invoiceState, invoiceTotal, lineTotal, MAX_CENTS, netPaid, type Method } from "../lib/money";
import { isDateOnly, todayNairobi } from "../lib/renewals";
import { isClientRole } from "../lib/capabilities";

type Cur = Awaited<ReturnType<typeof requireMember>>;
const RECENT_MIN = 30;
const needRecent = (cur: Cur) => { if (Date.now() - cur.session.recentAuthAt.getTime() > RECENT_MIN * 60e3) throw new Error("REAUTH"); };
const id = z.string().min(1).max(60);
const date = z.string().refine(isDateOnly, "Use a real date");
const cents = z.number().int().min(1).max(MAX_CENTS);
const methodEnum = z.enum(Object.keys(METHODS) as [Method, ...Method[]]);
const lines = z.array(z.object({ description: z.string().trim().min(1).max(200), qty: z.number().positive().max(100000).refine((n) => Math.round(n * 100) === n * 100, "At most 2 decimals"), unit: z.number().int().min(0).max(MAX_CENTS) })).min(1).max(40);

const view = (inv: InvoiceDoc, clientName: string, pays: PaymentDoc[], today: string) => {
  const paid = netPaid(pays);
  return { id: inv._id, number: inv.number, clientId: inv.clientId, clientName, status: inv.status, issuedOn: inv.issuedOn, dueOn: inv.dueOn, total: inv.total, paid, balance: inv.status === "issued" ? inv.total - paid : 0, state: invoiceState(inv.status, inv.total, paid, inv.dueOn, today), notes: inv.notes, voidReason: inv.voidReason, items: inv.items.map((l) => ({ ...l, amount: lineTotal(l) })) };
};
/** Staff need billing.view and the client in scope. A client sign-in sees only its own client's issued invoices, and only as owner or billing contact. */
async function reach(cur: Cur) {
  if (isClientRole(cur.me.role)) {
    if (!cur.caps.has("portal.own") || !cur.member.clientId || cur.me.role === "client_viewer") throw new Error("You do not have permission to do this.");
    return { ids: [cur.member.clientId], client: true };
  }
  await requireMember("billing.view");
  return { ids: await visibleClientIds(cur), client: false };
}

export const listInvoices = createServerFn({ method: "GET" })
  .inputValidator(z.object({ clientId: id.optional(), q: z.string().trim().max(60).optional() }).default({}))
  .handler(async ({ data }) => {
    const cur = await requireMember();
    const r = await reach(cur);
    const d = await db(), today = todayNairobi();
    const f: Record<string, unknown> = {};
    if (r.ids) f["clientId"] = data.clientId ? (r.ids.includes(data.clientId) ? data.clientId : "none") : { $in: r.ids };
    else if (data.clientId) f["clientId"] = data.clientId;
    if (r.client) f["status"] = { $in: ["issued", "void"] };
    if (data.q) f["number"] = { $regex: escapeRe(data.q), $options: "i" };
    const rows = await d.collection<InvoiceDoc>("invoices").find(f).sort({ createdAt: -1 }).limit(500).toArray();
    const pays = await paymentsFor(rows.map((x) => x._id));
    const names = new Map((await d.collection<ClientDoc>("clients").find({ _id: { $in: [...new Set(rows.map((x) => x.clientId))] } }, { projection: { name: 1 } }).toArray()).map((c) => [c._id, c.name]));
    const list = rows.map((x) => view(x, names.get(x.clientId) ?? "Client", pays.get(x._id) ?? [], today));
    const month = today.slice(0, 7);
    const monthPay = [...pays.values()].flat().filter((p) => p.paidOn.startsWith(month)).reduce((s, p) => s + (p.kind === "payment" ? p.amount : -p.amount), 0);
    const live = list.filter((x) => x.status === "issued");
    return {
      today, invoices: list,
      summary: { outstanding: live.reduce((s, x) => s + x.balance, 0), overdue: live.filter((x) => x.state === "overdue").reduce((s, x) => s + x.balance, 0), collectedThisMonth: monthPay },
      can: { create: cur.caps.has("billing.invoice.create"), issue: cur.caps.has("billing.invoice.issue"), pay: cur.caps.has("billing.payment.record"), refund: cur.caps.has("billing.refund") },
    };
  });

export const getInvoice = createServerFn({ method: "GET" }).inputValidator(z.object({ id })).handler(async ({ data }) => {
  const cur = await requireMember();
  const r = await reach(cur);
  const d = await db(), inv = await d.collection<InvoiceDoc>("invoices").findOne({ _id: data.id });
  if (!inv || (r.ids && !r.ids.includes(inv.clientId)) || (r.client && inv.status === "draft")) throw new Error("Invoice not found.");
  const c = await d.collection<ClientDoc>("clients").findOne({ _id: inv.clientId });
  const pays = (await paymentsFor([inv._id])).get(inv._id) ?? [];
  return {
    invoice: view(inv, c?.name ?? "Client", pays, todayNairobi()),
    payments: pays.map((p) => ({ id: p._id, kind: p.kind, amount: p.amount, paidOn: p.paidOn, method: p.method, methodLabel: METHODS[p.method], reference: p.reference, note: p.note, byName: p.byName })),
    can: { edit: !r.client && cur.caps.has("billing.invoice.create") && inv.status === "draft", issue: !r.client && cur.caps.has("billing.invoice.issue"), pay: !r.client && cur.caps.has("billing.payment.record"), refund: !r.client && cur.caps.has("billing.refund") },
  };
});

export const saveDraft = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: id.optional(), clientId: id, dueOn: date, items: lines, notes: z.string().trim().max(1000) }))
  .handler(async ({ data }) => {
    const cur = await requireMember("billing.invoice.create");
    const c = await clientFor(cur, data.clientId);
    const total = invoiceTotal(data.items);
    if (total <= 0) throw new Error("The invoice total must be more than zero.");
    if (total > MAX_CENTS) throw new Error("That total is too large.");
    const col = (await db()).collection<InvoiceDoc>("invoices"), now = new Date();
    if (data.id) {
      const cur0 = await col.findOne({ _id: data.id });
      if (!cur0 || cur0.status !== "draft") throw new Error("Only a draft can be changed. Issued invoices stay as they were issued.");
      await clientFor(cur, cur0.clientId);
      await col.updateOne({ _id: cur0._id }, { $set: { clientId: c._id, dueOn: data.dueOn, items: data.items, notes: data.notes, total, updatedAt: now } });
      await audit({ member: who(cur), action: "invoice.draft.updated", target: `draft for ${c.name}`, detail: formatKes(total), ip: clientIp() });
      return { id: cur0._id };
    }
    const _id = crypto.randomUUID();
    await col.insertOne({ _id, number: null, clientId: c._id, status: "draft", issuedOn: null, dueOn: data.dueOn, items: data.items, notes: data.notes, total, voidReason: "", createdBy: cur.me.id, createdAt: now, updatedAt: now });
    await audit({ member: who(cur), action: "invoice.draft.created", target: `draft for ${c.name}`, detail: formatKes(total), ip: clientIp() });
    return { id: _id };
  });

export const issueInvoice = createServerFn({ method: "POST" }).inputValidator(z.object({ id })).handler(async ({ data }) => {
  const cur = await requireMember("billing.invoice.issue");
  const col = (await db()).collection<InvoiceDoc>("invoices");
  const inv = await col.findOne({ _id: data.id });
  if (!inv) throw new Error("Invoice not found.");
  const c = await clientFor(cur, inv.clientId);
  if (inv.status !== "draft") throw new Error("This invoice has already been issued.");
  const today = todayNairobi();
  if (inv.dueOn < today) throw new Error("The due date is in the past. Change it before issuing.");
  const number = await nextInvoiceNumber();
  const r = await col.updateOne({ _id: inv._id, status: "draft" }, { $set: { status: "issued", number, issuedOn: today, updatedAt: new Date() } });
  if (!r.modifiedCount) throw new Error("This invoice has already been issued.");
  await audit({ member: who(cur), action: "invoice.issued", target: `${number} for ${c.name}`, detail: formatKes(inv.total), ip: clientIp() });
  await logActivity(cur, c._id, "billing", `Invoice ${number} issued for ${formatKes(inv.total)}, due ${inv.dueOn}`);
  return { number };
});

export const voidInvoice = createServerFn({ method: "POST" }).inputValidator(z.object({ id, reason: z.string().trim().min(3).max(300) })).handler(async ({ data }) => {
  const cur = await requireMember("billing.invoice.issue"); needRecent(cur);
  const col = (await db()).collection<InvoiceDoc>("invoices");
  const inv = await col.findOne({ _id: data.id });
  if (!inv) throw new Error("Invoice not found.");
  const c = await clientFor(cur, inv.clientId);
  if (inv.status !== "issued") throw new Error("Only an issued invoice can be voided.");
  const pays = (await paymentsFor([inv._id])).get(inv._id) ?? [];
  if (netPaid(pays) !== 0) throw new Error("This invoice has payments. Refund them first, then void it.");
  await col.updateOne({ _id: inv._id }, { $set: { status: "void", voidReason: data.reason, updatedAt: new Date() } });
  await audit({ member: who(cur), action: "invoice.voided", target: `${inv.number} for ${c.name}`, detail: data.reason, ip: clientIp() });
  await logActivity(cur, c._id, "billing", `Invoice ${inv.number} voided: ${data.reason}`);
  return { ok: true as const };
});

async function movement(cur: Cur, kind: "payment" | "refund", d: { invoiceId: string; amount: number; paidOn: string; method: Method; reference: string; note: string }) {
  const db0 = await db(), inv = await db0.collection<InvoiceDoc>("invoices").findOne({ _id: d.invoiceId });
  if (!inv) throw new Error("Invoice not found.");
  const c = await clientFor(cur, inv.clientId);
  if (inv.status !== "issued") throw new Error("Payments can only be recorded on an issued invoice.");
  if (d.paidOn > todayNairobi()) throw new Error("The date cannot be in the future.");
  const ref = d.reference.trim();
  if (kind === "payment" && ref) {
    const dup = await db0.collection<PaymentDoc>("payments").findOne({ kind: "payment", reference: { $regex: `^${escapeRe(ref)}$`, $options: "i" } });
    if (dup) throw new Error("That reference has already been recorded.");
  }
  const pays = (await paymentsFor([inv._id])).get(inv._id) ?? [], paid = netPaid(pays);
  if (kind === "payment" && d.amount > inv.total - paid) throw new Error(`That is more than the balance of ${formatKes(inv.total - paid)}.`);
  if (kind === "refund" && d.amount > paid) throw new Error(`You can refund at most ${formatKes(paid)}.`);
  await db0.collection<PaymentDoc>("payments").insertOne({ _id: newPaymentId(), invoiceId: inv._id, clientId: c._id, kind, amount: d.amount, paidOn: d.paidOn, method: d.method, reference: ref, note: d.note, byId: cur.me.id, byName: cur.me.name, at: new Date() });
  await audit({ member: who(cur), action: kind === "payment" ? "payment.recorded" : "payment.refunded", target: `${inv.number} for ${c.name}`, detail: `${formatKes(d.amount)} ${METHODS[d.method]}${ref ? ` ${ref}` : ""}`, ip: clientIp() });
  await logActivity(cur, c._id, "billing", `${kind === "payment" ? "Payment" : "Refund"} of ${formatKes(d.amount)} on ${inv.number}`);
}
const moveShape = { invoiceId: id, amount: cents, paidOn: date, method: methodEnum, reference: z.string().trim().max(80), note: z.string().trim().max(300) };

export const recordPayment = createServerFn({ method: "POST" }).inputValidator(z.object(moveShape)).handler(async ({ data }) => {
  const cur = await requireMember("billing.payment.record");
  await movement(cur, "payment", data);
  return { ok: true as const };
});
export const refundPayment = createServerFn({ method: "POST" }).inputValidator(z.object(moveShape)).handler(async ({ data }) => {
  const cur = await requireMember("billing.refund"); needRecent(cur);
  if (!data.note) throw new Error("Say why the refund is being made.");
  await movement(cur, "refund", data);
  return { ok: true as const };
});
