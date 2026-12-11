import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { db } from "../server/db";
import { audit } from "../server/audit";
import { clientIp, requireMember, who } from "../server/session";
import { visibleClientIds, type ClientDoc } from "../server/records";
import { paymentsFor, type InvoiceDoc, type PaymentDoc } from "../server/billing";
import type { ContractDoc } from "../server/contracts";
import type { RenewalDoc } from "../server/reminders";
import { cents, toCsv } from "../lib/csv";
import { phaseTotal } from "../lib/contracts";
import { daysLeft, todayNairobi, KINDS } from "../lib/renewals";
import { invoiceState, netPaid } from "../lib/money";

const scope = async (cur: Awaited<ReturnType<typeof requireMember>>) => { const ids = await visibleClientIds(cur); return ids ? { clientId: { $in: ids } } : {}; };

/** Money and work at a glance: collected per month, what is owed, contracts and phases, and what renews soon. */
export const getReport = createServerFn({ method: "GET" }).handler(async () => {
  const cur = await requireMember("billing.report");
  const d = await db(), f = await scope(cur), today = todayNairobi();
  const invs = await d.collection<InvoiceDoc>("invoices").find({ ...f, status: "issued" }).toArray();
  const pays = await paymentsFor(invs.map((i) => i._id));
  const months: string[] = [];
  for (let i = 5; i >= 0; i--) { const t = new Date(`${today.slice(0, 7)}-01T00:00:00Z`); t.setUTCMonth(t.getUTCMonth() - i); months.push(t.toISOString().slice(0, 7)); }
  const collected = new Map(months.map((m) => [m, 0])), billed = new Map(months.map((m) => [m, 0]));
  let outstanding = 0, overdue = 0;
  const aging = { current: 0, d1_30: 0, d31_60: 0, d60: 0 };
  for (const i of invs) {
    const p = pays.get(i._id) ?? [], paid = netPaid(p), bal = i.total - paid;
    const m = (i.issuedOn ?? "").slice(0, 7); if (billed.has(m)) billed.set(m, billed.get(m)! + i.total);
    for (const x of p) { const k = x.paidOn.slice(0, 7); if (collected.has(k)) collected.set(k, collected.get(k)! + (x.kind === "payment" ? x.amount : -x.amount)); }
    if (bal > 0) {
      outstanding += bal;
      if (invoiceState(i.status, i.total, paid, i.dueOn, today) === "overdue") {
        overdue += bal; const late = -daysLeft(i.dueOn, today);
        if (late <= 30) aging.d1_30 += bal; else if (late <= 60) aging.d31_60 += bal; else aging.d60 += bal;
      } else aging.current += bal;
    }
  }
  const cons = await d.collection<ContractDoc>("contracts").find(f).toArray();
  const byStatus = { draft: 0, sent: 0, signed: 0, superseded: 0 };
  let signedValue = 0, unbilled = 0, phasesDone = 0, phasesAll = 0;
  for (const c of cons) {
    byStatus[c.status]++;
    if (c.status === "signed") { signedValue += phaseTotal(c.phases); for (const p of c.phases) { phasesAll++; if (p.status === "done") phasesDone++; else unbilled += p.amount; } }
  }
  const ren = await d.collection<RenewalDoc>("renewals").find({ ...f, archived: false }).toArray();
  const soon = ren.map((r) => ({ r, days: daysLeft(r.expiresOn, today) })).filter((x) => x.days <= 30).sort((a, b) => a.days - b.days).slice(0, 10);
  const names = new Map((await d.collection<ClientDoc>("clients").find({ _id: { $in: soon.map((x) => x.r.clientId) } }, { projection: { name: 1 } }).toArray()).map((c) => [c._id, c.name]));
  const cl = await d.collection<ClientDoc>("clients").aggregate<{ _id: string; n: number }>([{ $match: cur.role?.scope === "everything" ? {} : { _id: { $in: (await visibleClientIds(cur)) ?? [] } } }, { $group: { _id: "$status", n: { $sum: 1 } } }]).toArray();
  return {
    months: months.map((m) => ({ month: m, billed: billed.get(m)!, collected: collected.get(m)! })), outstanding, overdue, aging,
    contracts: { ...byStatus, signedValue, unbilled, phasesDone, phasesAll }, clients: Object.fromEntries(cl.map((x) => [x._id, x.n])) as Record<string, number>,
    renewals: soon.map((x) => ({ name: x.r.name, kind: KINDS[x.r.kind], client: names.get(x.r.clientId) ?? "Client", expiresOn: x.r.expiresOn, days: x.days })),
    canExport: cur.caps.has("export.run"), canBackup: cur.caps.has("export.run") && cur.role?.scope === "everything",
  };
});

const SETS = ["clients", "invoices", "payments", "contracts", "renewals"] as const;
/** CSV of one record set, limited to the clients this member may see. Needs a recent sign-in and is logged. */
export const exportCsv = createServerFn({ method: "POST" }).inputValidator(z.object({ set: z.enum(SETS) })).handler(async ({ data }) => {
  const cur = await requireMember("export.run");
  if (Date.now() - cur.session.recentAuthAt.getTime() > 30 * 60e3) throw new Error("REAUTH");
  const d = await db(), f = await scope(cur);
  const names = new Map((await d.collection<ClientDoc>("clients").find({}, { projection: { name: 1 } }).toArray()).map((c) => [c._id, c.name]));
  const nm = (id: string) => names.get(id) ?? "";
  let csv = "";
  if (data.set === "clients") {
    const ids = await visibleClientIds(cur);
    const rows = await d.collection<ClientDoc>("clients").find(ids ? { _id: { $in: ids } } : {}).sort({ name: 1 }).toArray();
    csv = toCsv(["Name", "Type", "Status", "Email", "Phone", "Address", "Website", "Created"], rows.map((c) => [c.name, c.kind, c.status, c.email, c.phone, c.address, c.website, c.createdAt.toISOString().slice(0, 10)]));
  } else if (data.set === "invoices") {
    const rows = await d.collection<InvoiceDoc>("invoices").find(f).sort({ createdAt: 1 }).toArray(), pays = await paymentsFor(rows.map((i) => i._id)), today = todayNairobi();
    csv = toCsv(["Number", "Client", "Status", "State", "Issued", "Due", "Total KES", "Paid KES", "Balance KES"], rows.map((i) => { const paid = netPaid(pays.get(i._id) ?? []); return [i.number ?? "", nm(i.clientId), i.status, invoiceState(i.status, i.total, paid, i.dueOn, today), i.issuedOn ?? "", i.dueOn, cents(i.total), cents(paid), cents(i.status === "issued" ? i.total - paid : 0)]; }));
  } else if (data.set === "payments") {
    const rows = await d.collection<PaymentDoc>("payments").find(f).sort({ paidOn: 1, at: 1 }).toArray();
    const inv = new Map((await d.collection<InvoiceDoc>("invoices").find({ _id: { $in: rows.map((p) => p.invoiceId) } }, { projection: { number: 1 } }).toArray()).map((i) => [i._id, i.number ?? ""]));
    csv = toCsv(["Date", "Client", "Invoice", "Kind", "Amount KES", "Method", "Reference", "Note", "Recorded by"], rows.map((p) => [p.paidOn, nm(p.clientId), inv.get(p.invoiceId) ?? "", p.kind, cents(p.amount), p.method, p.reference, p.note, p.byName]));
  } else if (data.set === "contracts") {
    const rows = await d.collection<ContractDoc>("contracts").find(f).sort({ createdAt: 1 }).toArray();
    csv = toCsv(["Title", "Client", "Package", "Status", "Total KES", "Phases done", "Phases", "Sent", "Signed by", "Signed"], rows.map((c) => [c.title, nm(c.clientId), c.package, c.status, cents(phaseTotal(c.phases)), c.phases.filter((p) => p.status === "done").length, c.phases.length, c.sentAt?.toISOString().slice(0, 10) ?? "", c.signature?.name ?? "", c.signature?.at.toISOString().slice(0, 10) ?? ""]));
  } else {
    const rows = await d.collection<RenewalDoc>("renewals").find(f).sort({ expiresOn: 1 }).toArray();
    csv = toCsv(["Name", "Kind", "Client", "Provider", "Expires", "Auto-renew", "Archived", "Note"], rows.map((r) => [r.name, KINDS[r.kind], nm(r.clientId), r.provider, r.expiresOn, r.autoRenew ? "yes" : "no", r.archived ? "yes" : "no", r.note]));
  }
  await audit({ member: who(cur), action: "export.run", target: data.set, detail: `${csv.split("\r\n").length - 2} rows`, ip: clientIp() });
  return { csv, filename: `webbora-${data.set}-${todayNairobi()}.csv` };
});

const BACKUP = ["clients", "contacts", "sites", "renewals", "notes", "activity", "access_refs", "maintenance", "contracts", "invoices", "payments", "roles", "counters", "audit"] as const;
/** Everything except sign-in secrets, as one JSON file, for the owner only. Members are listed without password hashes or two-step secrets. */
export const exportBackup = createServerFn({ method: "POST" }).handler(async () => {
  const cur = await requireMember("export.run");
  if (cur.role?.scope !== "everything") throw new Error("Only someone who can see everything can make a full backup.");
  if (Date.now() - cur.session.recentAuthAt.getTime() > 30 * 60e3) throw new Error("REAUTH");
  const d = await db(), data: Record<string, unknown[]> = {};
  for (const c of BACKUP) data[c] = await d.collection(c).find({}).toArray();
  data["members"] = await d.collection("members").find({}, { projection: { email: 1, name: 1, role: 1, status: 1, clientId: 1, createdAt: 1 } }).toArray();
  const counts = Object.fromEntries(Object.entries(data).map(([k, v]) => [k, v.length]));
  await audit({ member: who(cur), action: "backup.run", target: "full backup", detail: JSON.stringify(counts), ip: clientIp() });
  return { json: JSON.stringify({ app: "webbora-studio", at: new Date().toISOString(), counts, data }), filename: `webbora-backup-${todayNairobi()}.json` };
});
