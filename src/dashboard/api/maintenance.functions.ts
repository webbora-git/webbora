import { createServerFn } from "@tanstack/react-start";
import { notifCol } from "../server/push";
import { z } from "zod";
import { db } from "../server/db";
import { audit } from "../server/audit";
import { clientIp, newId, requireMember, who, type MemberDoc } from "../server/session";
import { clientFor, logActivity, visibleClientIds, type ClientDoc, type SiteDoc } from "../server/records";
import type { NotificationDoc } from "../server/reminders";
import { isDateOnly, todayNairobi } from "../lib/renewals";
import { isClientRole } from "../lib/capabilities";

export const WORK_KINDS = { maintenance: "Maintenance", incident: "Incident" } as const;
export const WORK_STATUS = { planned: "Planned", in_progress: "In progress", monitoring: "Monitoring", done: "Done" } as const;
export const SEVERITY = { low: "Low", medium: "Medium", high: "High" } as const;
type Kind = keyof typeof WORK_KINDS;
type Status = keyof typeof WORK_STATUS;
type Sev = keyof typeof SEVERITY;
export type WorkDoc = { _id: string; clientId: string; siteId: string | null; kind: Kind; title: string; status: Status; severity: Sev; on: string; resolvedOn: string | null; details: string; shareWithClient: boolean; updates: { at: Date; byName: string; text: string }[]; createdBy: string; createdAt: Date; updatedAt: Date };

const id = z.string().min(1).max(60);
const date = z.string().refine(isDateOnly, "Use a real date");
type Cur = Awaited<ReturnType<typeof requireMember>>;
const out = (w: WorkDoc, clientName: string, siteName: string) => ({ id: w._id, clientId: w.clientId, clientName, siteId: w.siteId, siteName, kind: w.kind, kindLabel: WORK_KINDS[w.kind], title: w.title, status: w.status, statusLabel: WORK_STATUS[w.status], severity: w.severity, severityLabel: SEVERITY[w.severity], on: w.on, resolvedOn: w.resolvedOn, details: w.details, shareWithClient: w.shareWithClient, updates: w.updates.map((u) => ({ at: u.at.toISOString(), byName: u.byName, text: u.text })) });

/** Staff need maintenance.view and the client in scope. A client sign-in sees only entries marked as shared, for its own client. */
async function reach(cur: Cur) {
  if (isClientRole(cur.me.role)) {
    if (!cur.caps.has("portal.own") || !cur.member.clientId) throw new Error("You do not have permission to do this.");
    return { ids: [cur.member.clientId], client: true };
  }
  await requireMember("maintenance.view");
  return { ids: await visibleClientIds(cur), client: false };
}

export const listWork = createServerFn({ method: "GET" }).inputValidator(z.object({ clientId: id.optional(), open: z.boolean().optional() }).default({})).handler(async ({ data }) => {
  const cur = await requireMember(), r = await reach(cur), d = await db();
  const f: Record<string, unknown> = {};
  if (r.ids) f["clientId"] = data.clientId ? (r.ids.includes(data.clientId) ? data.clientId : "none") : { $in: r.ids };
  else if (data.clientId) f["clientId"] = data.clientId;
  if (r.client) f["shareWithClient"] = true;
  if (data.open) f["status"] = { $ne: "done" };
  const rows = await d.collection<WorkDoc>("maintenance").find(f).sort({ status: 1, on: -1 }).limit(300).toArray();
  const names = new Map((await d.collection<ClientDoc>("clients").find({ _id: { $in: [...new Set(rows.map((x) => x.clientId))] } }, { projection: { name: 1 } }).toArray()).map((c) => [c._id, c.name]));
  const sites = new Map((await d.collection<SiteDoc>("sites").find({ _id: { $in: rows.map((x) => x.siteId).filter((x): x is string => !!x) } }, { projection: { name: 1 } }).toArray()).map((s) => [s._id, s.name]));
  const edit = !r.client && cur.caps.has("maintenance.edit");
  const clients = edit ? (await d.collection<ClientDoc>("clients").find(r.ids ? { _id: { $in: r.ids } } : {}, { projection: { name: 1 } }).sort({ name: 1 }).limit(500).toArray()).map((c) => ({ id: c._id, name: c.name })) : [];
  return { items: rows.map((w) => out(w, names.get(w.clientId) ?? "Client", w.siteId ? sites.get(w.siteId) ?? "" : "")), can: { edit }, clients, today: todayNairobi() };
});

export const clientSites = createServerFn({ method: "GET" }).inputValidator(z.object({ clientId: id })).handler(async ({ data }) => {
  const cur = await requireMember("maintenance.edit");
  await clientFor(cur, data.clientId);
  return (await (await db()).collection<SiteDoc>("sites").find({ clientId: data.clientId }, { projection: { name: 1 } }).toArray()).map((s) => ({ id: s._id, name: s.name }));
});

const shape = z.object({ clientId: id, siteId: id.nullable(), kind: z.enum(["maintenance", "incident"]), title: z.string().trim().min(3).max(140), severity: z.enum(["low", "medium", "high"]), on: date, details: z.string().trim().max(1500), shareWithClient: z.boolean() });

export const createWork = createServerFn({ method: "POST" }).inputValidator(shape).handler(async ({ data }) => {
  const cur = await requireMember("maintenance.edit");
  const c = await clientFor(cur, data.clientId), d = await db(), now = new Date();
  if (data.siteId && !(await d.collection<SiteDoc>("sites").findOne({ _id: data.siteId, clientId: c._id }))) throw new Error("Site not found for this client.");
  const _id = newId();
  await d.collection<WorkDoc>("maintenance").insertOne({ _id, ...data, status: data.kind === "incident" ? "in_progress" : "planned", resolvedOn: null, updates: [], createdBy: cur.me.id, createdAt: now, updatedAt: now });
  await audit({ member: who(cur), action: `${data.kind}.logged`, target: `${data.title} for ${c.name}`, ip: clientIp() });
  await logActivity(cur, c._id, "maintenance", `${WORK_KINDS[data.kind]} logged: ${data.title}`);
  if (data.shareWithClient) await tell(c._id, `${WORK_KINDS[data.kind]}: ${data.title}`, data.on);
  return { id: _id };
});

async function tell(clientId: string, title: string, body: string) {
  const d = await db(), to = await d.collection<MemberDoc>("members").find({ clientId, status: "active" }).toArray();
  if (to.length) await notifCol(d).insertMany(to.map((m) => ({ _id: newId(), memberId: m._id, title, body, link: "/dashboard/maintenance", at: new Date(), readAt: null, key: `work|${Date.now()}` })));
}

/** Move an entry along and add a note. Closing it records the day it finished. Shared entries tell the client. */
export const updateWork = createServerFn({ method: "POST" }).inputValidator(z.object({ id, status: z.enum(["planned", "in_progress", "monitoring", "done"]), text: z.string().trim().max(500), shareWithClient: z.boolean() })).handler(async ({ data }) => {
  const cur = await requireMember("maintenance.edit");
  const d = await db(), col = d.collection<WorkDoc>("maintenance"), w = await col.findOne({ _id: data.id });
  if (!w) throw new Error("Entry not found.");
  const c = await clientFor(cur, w.clientId);
  const resolvedOn = data.status === "done" ? (w.resolvedOn ?? todayNairobi()) : null;
  const set = { status: data.status, resolvedOn, shareWithClient: data.shareWithClient, updatedAt: new Date() };
  await col.updateOne({ _id: w._id }, data.text ? { $set: set, $push: { updates: { at: new Date(), byName: cur.me.name, text: data.text } } } : { $set: set });
  await audit({ member: who(cur), action: "maintenance.updated", target: `${w.title} for ${c.name}`, detail: data.status, ip: clientIp() });
  if (data.shareWithClient && (data.text || data.status !== w.status)) await tell(c._id, `${WORK_KINDS[w.kind]} update: ${w.title}`, data.text || WORK_STATUS[data.status]);
  return { ok: true as const };
});
