import { db } from "./db";
import { newId, customRoles, type MemberDoc } from "./session";
import { BUILTIN_ROLES, isClientRole, resolveCapabilities, type Capability } from "../lib/capabilities";
import { KINDS, daysLeft, dueReminder, todayNairobi, when, type Kind } from "../lib/renewals";
import type { ClientDoc } from "./records";
import type { InvoiceDoc, PaymentDoc } from "./billing";
import { formatKes, netPaid } from "../lib/money";

export type RenewalDoc = { _id: string; clientId: string; kind: Kind; name: string; provider: string; expiresOn: string; autoRenew: boolean; note: string; archived: boolean; createdAt: Date; updatedAt: Date };
export type NotificationDoc = { _id: string; memberId: string; title: string; body: string; link: string; at: Date; readAt: Date | null; key: string };
type SentDoc = { _id: string; renewalId: string; expiresOn: string; offset: number; at: Date };

/** The capability that lets a staff member see a renewal of this kind. */
export const viewCap = (k: Kind): Capability => (k === "domain" ? "domains.view" : "hosting.view");
export const editCap = (k: Kind): Capability => (k === "domain" ? "domains.edit" : "hosting.edit");

let lastRun = 0;
/**
 * Sends every reminder that is due. It is safe to run as often as you like: each (renewal, expiry date, day mark) is recorded once,
 * so nothing is sent twice, and renewing with a new date starts a fresh set. It runs whenever the dashboard asks for notifications
 * and at most every five minutes per server, so no scheduled job is needed for in-app reminders.
 */
export async function runReminders(force = false) {
  if (!force && Date.now() - lastRun < 5 * 60e3) return 0;
  lastRun = Date.now();
  const d = await db();
  const settings = await d.collection<{ _id: string; reminderOffsets?: number[] }>("settings").findOne({ _id: "main" });
  const offsets = (settings?.reminderOffsets?.length ? settings.reminderOffsets : [90, 30, 7, 1]).filter((n) => n >= 0);
  const today = todayNairobi();
  const horizon = Math.max(...offsets, 0);
  const list = await d.collection<RenewalDoc>("renewals").find({ archived: false }).toArray();
  const due = list.filter((r) => daysLeft(r.expiresOn, today) <= horizon);
  let made = await overdueInvoices(today);
  if (!due.length) return made;
  const [members, roles, clients] = await Promise.all([
    d.collection<MemberDoc>("members").find({ status: "active" }).toArray(), customRoles(),
    d.collection<ClientDoc>("clients").find({ _id: { $in: [...new Set(due.map((r) => r.clientId))] } }).toArray(),
  ]);
  const cmap = new Map(clients.map((c) => [c._id, c]));
  const roleOf = (k: string) => BUILTIN_ROLES.find((r) => r.key === k) ?? roles.find((r) => r.key === k);
  for (const r of due) {
    const days = daysLeft(r.expiresOn, today);
    const sentRows = await d.collection<SentDoc>("reminders_sent").find({ renewalId: r._id, expiresOn: r.expiresOn }).toArray();
    const next = dueReminder(days, offsets, sentRows.map((x) => x.offset));
    if (!next) continue;
    // Record first: if another request got there at the same moment, the unique key stops us from sending twice.
    let won = false;
    for (const o of next.mark) {
      try { await d.collection<SentDoc>("reminders_sent").insertOne({ _id: `${r._id}|${r.expiresOn}|${o}`, renewalId: r._id, expiresOn: r.expiresOn, offset: o, at: new Date() }); if (o === next.fire) won = true; } catch { /* already recorded */ }
    }
    if (!won) continue;
    const client = cmap.get(r.clientId);
    const title = `${KINDS[r.kind]} ${r.name} ${when(days)}`;
    const body = `${client?.name ?? "Client"} · ${r.provider ? `${r.provider} · ` : ""}${r.autoRenew ? "auto-renew is on" : "auto-renew is off"} · date ${r.expiresOn}`;
    const to = members.filter((m) => {
      const role = roleOf(m.role);
      if (isClientRole(m.role)) return m.clientId === r.clientId && (m.role === "client_owner" || m.role === "client_viewer");
      const caps = resolveCapabilities(role, m.extraCaps);
      const sees = caps.has(viewCap(r.kind)) || caps.has("reminders.view");
      const admin = m.role === "owner" || m.role === "administrator";
      const mine = role?.scope === "everything" || (client?.assignedTo ?? []).includes(m._id) || (role?.scope === "own" && client?.createdBy === m._id);
      return admin || (sees && mine);
    });
    if (!to.length) continue;
    await d.collection<NotificationDoc>("notifications").insertMany(to.map((m) => ({ _id: newId(), memberId: m._id, title, body, link: isClientRole(m.role) ? "/dashboard" : "/dashboard/renewals", at: new Date(), readAt: null, key: `${r._id}|${r.expiresOn}|${next.fire}` })));
    made += to.length;
  }
  return made;
}

/**
 * One notice per invoice once its due date has passed with money still owing. It goes to finance staff who can see that client
 * and to the client's owner and billing contact. Recorded like renewal reminders, so it is never sent twice.
 */
async function overdueInvoices(today: string) {
  const d = await db();
  const late = await d.collection<InvoiceDoc>("invoices").find({ status: "issued", dueOn: { $lt: today } }).toArray();
  if (!late.length) return 0;
  const pays = await d.collection<PaymentDoc>("payments").find({ invoiceId: { $in: late.map((i) => i._id) } }).toArray();
  const [members, roles, clients] = await Promise.all([
    d.collection<MemberDoc>("members").find({ status: "active" }).toArray(), customRoles(),
    d.collection<ClientDoc>("clients").find({ _id: { $in: [...new Set(late.map((i) => i.clientId))] } }).toArray(),
  ]);
  const cmap = new Map(clients.map((c) => [c._id, c]));
  const roleOf = (k: string) => BUILTIN_ROLES.find((r) => r.key === k) ?? roles.find((r) => r.key === k);
  let made = 0;
  for (const inv of late) {
    const owing = inv.total - netPaid(pays.filter((p) => p.invoiceId === inv._id));
    if (owing <= 0) continue;
    try { await d.collection<{ _id: string; renewalId: string; expiresOn: string; offset: number; at: Date }>("reminders_sent").insertOne({ _id: `inv|${inv._id}|${inv.dueOn}|overdue`, renewalId: inv._id, expiresOn: inv.dueOn, offset: -2, at: new Date() }); } catch { continue; }
    const client = cmap.get(inv.clientId);
    const days = -daysLeft(inv.dueOn, today);
    const title = `Invoice ${inv.number} is overdue`;
    const body = `${client?.name ?? "Client"} · ${formatKes(owing)} owing · ${days} ${days === 1 ? "day" : "days"} past the due date of ${inv.dueOn}`;
    const to = members.filter((m) => {
      if (isClientRole(m.role)) return m.clientId === inv.clientId && (m.role === "client_owner" || m.role === "client_billing");
      const role = roleOf(m.role);
      const mine = role?.scope === "everything" || (client?.assignedTo ?? []).includes(m._id) || (role?.scope === "own" && client?.createdBy === m._id);
      return (m.role === "owner" || m.role === "administrator" || resolveCapabilities(role, m.extraCaps).has("billing.view")) && (m.role === "owner" || m.role === "administrator" || mine);
    });
    if (!to.length) continue;
    await d.collection<NotificationDoc>("notifications").insertMany(to.map((m) => ({ _id: newId(), memberId: m._id, title, body, link: "/dashboard/billing", at: new Date(), readAt: null, key: `inv|${inv._id}|${inv.dueOn}` })));
    made += to.length;
  }
  return made;
}
