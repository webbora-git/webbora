import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { db } from "../server/db";
import { audit } from "../server/audit";
import { clientIp, newId, requireMember, who } from "../server/session";
import { clientFor, logActivity, visibleClientIds, type ClientDoc } from "../server/records";
import { editCap, runReminders, viewCap, type NotificationDoc, type RenewalDoc } from "../server/reminders";
import { KINDS, KIND_KEYS, band, daysLeft, isDateOnly, todayNairobi, type Kind } from "../lib/renewals";
import { isClientRole } from "../lib/capabilities";

type Cur = Awaited<ReturnType<typeof requireMember>>;
const id = z.string().min(1).max(60);
const date = z.string().refine(isDateOnly, "Use a real date");
const kindEnum = z.enum(KIND_KEYS as [Kind, ...Kind[]]);

/** The kinds this member may see: their own capability for each, or every kind with "reminders for everyone". */
const kindsFor = (cur: Cur): Kind[] => KIND_KEYS.filter((k) => cur.caps.has(viewCap(k)) || cur.caps.has("reminders.view"));
const out = (r: RenewalDoc, name: string, today: string) => { const days = daysLeft(r.expiresOn, today); return { id: r._id, clientId: r.clientId, clientName: name, kind: r.kind, kindLabel: KINDS[r.kind], name: r.name, provider: r.provider, expiresOn: r.expiresOn, autoRenew: r.autoRenew, note: r.note, archived: r.archived, days, band: band(days) }; };

export const listRenewals = createServerFn({ method: "GET" })
  .inputValidator(z.object({ clientId: id.optional(), kind: kindEnum.optional(), within: z.number().int().min(0).max(3650).optional(), archived: z.boolean().optional() }).default({}))
  .handler(async ({ data }) => {
    const cur = await requireMember();
    const d = await db(), today = todayNairobi();
    const f: Record<string, unknown> = { archived: !!data.archived };
    if (isClientRole(cur.me.role)) {
      if (!cur.caps.has("portal.own") || !cur.member.clientId) throw new Error("You do not have permission to do this.");
      f["clientId"] = cur.member.clientId;
    } else {
      const kinds = kindsFor(cur);
      if (!kinds.length) { await requireMember("domains.view"); }
      f["kind"] = data.kind ? (kinds.includes(data.kind) ? data.kind : "none") : { $in: kinds };
      const ids = await visibleClientIds(cur);
      if (data.clientId) { await clientFor(cur, data.clientId); f["clientId"] = data.clientId; } else if (ids) f["clientId"] = { $in: ids };
    }
    if (isClientRole(cur.me.role) && data.kind) f["kind"] = data.kind;
    if (data.within !== undefined) f["expiresOn"] = { $lte: new Date(Date.parse(`${today}T00:00:00Z`) + data.within * 86400000).toISOString().slice(0, 10) };
    const rows = await d.collection<RenewalDoc>("renewals").find(f).sort({ expiresOn: 1 }).limit(1000).toArray();
    const names = new Map((await d.collection<ClientDoc>("clients").find({ _id: { $in: [...new Set(rows.map((r) => r.clientId))] } }, { projection: { name: 1 } }).toArray()).map((c) => [c._id, c.name]));
    const canEdit = KIND_KEYS.filter((k) => cur.caps.has(editCap(k)));
    return { today, renewals: rows.map((r) => out(r, names.get(r.clientId) ?? "Client", today)), canEdit };
  });

export const saveRenewal = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: id.optional(), clientId: id, kind: kindEnum, name: z.string().trim().min(2).max(160), provider: z.string().trim().max(120), expiresOn: date, autoRenew: z.boolean(), note: z.string().trim().max(500) }))
  .handler(async ({ data }) => {
    const cur = await requireMember(editCap(data.kind));
    const c = await clientFor(cur, data.clientId);
    const col = (await db()).collection<RenewalDoc>("renewals"), now = new Date();
    const fields = { kind: data.kind, name: data.name, provider: data.provider, expiresOn: data.expiresOn, autoRenew: data.autoRenew, note: data.note };
    if (data.id) {
      const before = await col.findOne({ _id: data.id, clientId: c._id });
      if (!before) throw new Error("Renewal not found.");
      if (before.kind !== data.kind) await requireMember(editCap(before.kind));
      await col.updateOne({ _id: before._id }, { $set: { ...fields, updatedAt: now } });
    } else await col.insertOne({ _id: newId(), clientId: c._id, ...fields, archived: false, createdAt: now, updatedAt: now });
    await audit({ member: who(cur), action: data.id ? "renewal.updated" : "renewal.created", target: `${data.name} for ${c.name}`, detail: `expires ${data.expiresOn}`, ip: clientIp() });
    await logActivity(cur, c._id, "renewal", `${KINDS[data.kind]} ${data.name} ${data.id ? "updated" : "added"}, expires ${data.expiresOn}`);
    await runReminders(true);
    return { ok: true as const };
  });

/** "Renewed" means a new expiry date was typed in. It starts a fresh set of reminders for the new date. */
export const renewRenewal = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id, expiresOn: date }))
  .handler(async ({ data }) => {
    const col = (await db()).collection<RenewalDoc>("renewals");
    const r = await col.findOne({ _id: data.id });
    if (!r) throw new Error("Renewal not found.");
    const cur = await requireMember(editCap(r.kind));
    const c = await clientFor(cur, r.clientId);
    if (data.expiresOn <= r.expiresOn) throw new Error("The new date must be later than the current one.");
    await col.updateOne({ _id: r._id }, { $set: { expiresOn: data.expiresOn, updatedAt: new Date() } });
    await audit({ member: who(cur), action: "renewal.renewed", target: `${r.name} for ${c.name}`, detail: `${r.expiresOn} to ${data.expiresOn}`, ip: clientIp() });
    await logActivity(cur, c._id, "renewal", `${KINDS[r.kind]} ${r.name} renewed: ${r.expiresOn} to ${data.expiresOn}`);
    return { ok: true as const };
  });

/** Nothing is deleted: a renewal that is no longer tracked is archived and can be brought back. */
export const setRenewalArchived = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id, archived: z.boolean() }))
  .handler(async ({ data }) => {
    const col = (await db()).collection<RenewalDoc>("renewals");
    const r = await col.findOne({ _id: data.id });
    if (!r) throw new Error("Renewal not found.");
    const cur = await requireMember(editCap(r.kind));
    const c = await clientFor(cur, r.clientId);
    await col.updateOne({ _id: r._id }, { $set: { archived: data.archived, updatedAt: new Date() } });
    await audit({ member: who(cur), action: data.archived ? "renewal.archived" : "renewal.restored", target: `${r.name} for ${c.name}`, ip: clientIp() });
    await logActivity(cur, c._id, "renewal", `${KINDS[r.kind]} ${r.name} ${data.archived ? "archived" : "restored"}`);
    return { ok: true as const };
  });

export const unreadCount = createServerFn({ method: "GET" }).handler(async () => {
  const cur = await requireMember();
  await runReminders().catch(() => 0);
  return { unread: await (await db()).collection<NotificationDoc>("notifications").countDocuments({ memberId: cur.me.id, readAt: null }) };
});

export const listNotifications = createServerFn({ method: "GET" }).handler(async () => {
  const cur = await requireMember();
  await runReminders().catch(() => 0);
  const rows = await (await db()).collection<NotificationDoc>("notifications").find({ memberId: cur.me.id }).sort({ at: -1 }).limit(200).toArray();
  return { notifications: rows.map((n) => ({ id: n._id, title: n.title, body: n.body, link: n.link, at: n.at.toISOString(), read: !!n.readAt })) };
});

export const markNotificationsRead = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: id.optional() }))
  .handler(async ({ data }) => {
    const cur = await requireMember();
    await (await db()).collection<NotificationDoc>("notifications").updateMany({ memberId: cur.me.id, readAt: null, ...(data.id ? { _id: data.id } : {}) }, { $set: { readAt: new Date() } });
    return { ok: true as const };
  });

/** What a signed-in client sees on their dashboard: their own details and their own renewals. */
export const portalOverview = createServerFn({ method: "GET" }).handler(async () => {
  const cur = await requireMember("portal.own");
  const cid = cur.member.clientId;
  if (!cid) return { client: null, renewals: [] as ReturnType<typeof out>[], today: todayNairobi() };
  const d = await db(), today = todayNairobi();
  const c = await d.collection<ClientDoc>("clients").findOne({ _id: cid });
  const rows = await d.collection<RenewalDoc>("renewals").find({ clientId: cid, archived: false }).sort({ expiresOn: 1 }).toArray();
  return { client: c ? { name: c.name } : null, renewals: rows.map((r) => out(r, c?.name ?? "", today)), today };
});
