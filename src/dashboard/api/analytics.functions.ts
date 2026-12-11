import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { db } from "../server/db";
import { clientIp, currentMember, requireMember, type MemberDoc } from "../server/session";
import { sha256 } from "../server/security";
import type { AuditEntry } from "../server/audit";
import { BOT, cleanPath, deviceOf, lastDays, refHost } from "../lib/analytics";
import { todayNairobi } from "../lib/renewals";

type ViewDoc = { _id: string; at: Date; day: string; kind: "site" | "app"; path: string; ref: string; visitor: string; device: string; country: string; memberId: string | null };

/** Called by the public site and by the dashboard on every page change. It never fails loudly: a missed count is not worth an error. */
export const trackView = createServerFn({ method: "POST" }).inputValidator(z.object({ path: z.string().max(300), ref: z.string().max(300).optional(), app: z.boolean().optional() })).handler(async ({ data }) => {
  try {
    const ua = getRequestHeader("user-agent") ?? "";
    if (!ua || BOT.test(ua)) return { ok: true as const };
    const d = await db(), at = new Date(), day = todayNairobi(), path = cleanPath(data.path);
    const host = (getRequestHeader("host") ?? "").split(":")[0] ?? "";
    let memberId: string | null = null, kind: ViewDoc["kind"] = "site";
    if (data.app) { const cur = await currentMember(); if (!cur) return { ok: true as const }; memberId = cur.me.id; kind = "app"; if (!path.startsWith("/dashboard")) return { ok: true as const }; }
    else if (path.startsWith("/dashboard")) return { ok: true as const };
    await d.collection<ViewDoc>("views").insertOne({ _id: crypto.randomUUID(), at, day, kind, path, ref: kind === "site" ? refHost(data.ref ?? "", host) : "", visitor: sha256(`${day}|${clientIp()}|${ua}`).slice(0, 20), device: deviceOf(ua), country: (getRequestHeader("x-vercel-ip-country") ?? "").slice(0, 2).toUpperCase(), memberId });
  } catch { /* analytics must never break a page */ }
  return { ok: true as const };
});

const top = <T extends string>(rows: { _id: T; n: number }[], k = 8) => rows.slice(0, k).map((r) => ({ key: r._id, n: r.n }));
const tz = "Africa/Nairobi";

/** Everything on the Analytics page for the last 7, 30 or 90 days. */
export const getAnalytics = createServerFn({ method: "GET" }).inputValidator(z.object({ days: z.union([z.literal(7), z.literal(30), z.literal(90)]) })).handler(async ({ data }) => {
  await requireMember("analytics.view");
  const d = await db(), today = todayNairobi(), days = lastDays(data.days, today), from = days[0]!, since = new Date(`${from}T00:00:00+03:00`);
  const views = d.collection<ViewDoc>("views"), audit = d.collection<AuditEntry>("audit");
  const site = { kind: "site" as const, day: { $gte: from } }, app = { kind: "app" as const, day: { $gte: from } };
  const group = <K extends string>(match: object, key: string) => views.aggregate<{ _id: K; n: number }>([{ $match: match }, { $group: { _id: `$${key}`, n: { $sum: 1 } } }, { $sort: { n: -1 } }, { $limit: 12 }]).toArray();

  const [siteDay, topPages, refs, devices, countries, siteTotals] = await Promise.all([
    views.aggregate<{ _id: string; views: number; v: string[] }>([{ $match: site }, { $group: { _id: "$day", views: { $sum: 1 }, v: { $addToSet: "$visitor" } } }]).toArray(),
    group<string>(site, "path"), group<string>({ ...site, ref: { $ne: "" } }, "ref"), group<string>(site, "device"), group<string>({ ...site, country: { $ne: "" } }, "country"),
    views.aggregate<{ _id: null; views: number; visitors: number }>([{ $match: site }, { $group: { _id: { d: "$day", v: "$visitor" }, n: { $sum: 1 } } }, { $group: { _id: null, views: { $sum: "$n" }, visitors: { $sum: 1 } } }]).toArray(),
  ]);
  const byDay = new Map(siteDay.map((r) => [r._id, r]));
  const direct = (await views.countDocuments({ ...site, ref: "" }));

  const [appSections, appPeople, signinDay, failedSignins, auditDay, auditActions, auditActors, auditBad, members] = await Promise.all([
    views.aggregate<{ _id: string; n: number }>([{ $match: app }, { $group: { _id: { $ifNull: [{ $arrayElemAt: [{ $split: ["$path", "/"] }, 2] }, ""] }, n: { $sum: 1 } } }, { $sort: { n: -1 } }, { $limit: 12 }]).toArray(),
    views.aggregate<{ _id: string; n: number }>([{ $match: { ...app, memberId: { $ne: null } } }, { $group: { _id: "$memberId", n: { $sum: 1 } } }]).toArray(),
    audit.aggregate<{ _id: string; n: number }>([{ $match: { action: "auth.signin", result: "ok", at: { $gte: since } } }, { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$at", timezone: tz } }, n: { $sum: 1 } } }]).toArray(),
    audit.countDocuments({ action: "auth.signin", result: { $ne: "ok" }, at: { $gte: since } }),
    audit.aggregate<{ _id: string; n: number }>([{ $match: { at: { $gte: since } } }, { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$at", timezone: tz } }, n: { $sum: 1 } } }]).toArray(),
    audit.aggregate<{ _id: string; n: number }>([{ $match: { at: { $gte: since }, action: { $not: /^auth\./ } } }, { $group: { _id: "$action", n: { $sum: 1 } } }, { $sort: { n: -1 } }, { $limit: 10 }]).toArray(),
    audit.aggregate<{ _id: string; n: number }>([{ $match: { at: { $gte: since }, memberId: { $ne: null } } }, { $group: { _id: "$memberName", n: { $sum: 1 } } }, { $sort: { n: -1 } }, { $limit: 8 }]).toArray(),
    audit.countDocuments({ at: { $gte: since }, result: { $ne: "ok" } }),
    d.collection<MemberDoc>("members").find({}, { projection: { name: 1, email: 1, role: 1, status: 1, totp: 1 } }).toArray(),
  ]);
  const actByMember = new Map((await audit.aggregate<{ _id: string; n: number; last: Date }>([{ $match: { at: { $gte: since }, memberId: { $ne: null } } }, { $group: { _id: "$memberId", n: { $sum: 1 } } }]).toArray()).map((r) => [r._id, r.n]));
  const signinsBy = new Map((await audit.aggregate<{ _id: string; n: number }>([{ $match: { action: "auth.signin", result: "ok", at: { $gte: since }, memberId: { $ne: null } } }, { $group: { _id: "$memberId", n: { $sum: 1 } } }]).toArray()).map((r) => [r._id, r.n]));
  const lastIn = new Map((await audit.aggregate<{ _id: string; at: Date }>([{ $match: { action: "auth.signin", result: "ok", memberId: { $ne: null } } }, { $group: { _id: "$memberId", at: { $max: "$at" } } }]).toArray()).map((r) => [r._id, r.at]));
  const viewsBy = new Map(appPeople.map((r) => [r._id, r.n]));
  const sd = new Map(signinDay.map((r) => [r._id, r.n])), ad = new Map(auditDay.map((r) => [r._id, r.n]));
  const t = siteTotals[0] ?? { views: 0, visitors: 0 };
  const active = members.filter((m) => viewsBy.has(m._id) || actByMember.has(m._id) || signinsBy.has(m._id)).length;
  return {
    days: data.days, from, today,
    site: { views: t.views, visitors: t.visitors, perVisitor: t.visitors ? Math.round((t.views / t.visitors) * 10) / 10 : 0, directShare: t.views ? Math.round((direct / t.views) * 100) : 0, byDay: days.map((x) => ({ day: x, views: byDay.get(x)?.views ?? 0, visitors: byDay.get(x)?.v.length ?? 0 })), topPages: top(topPages, 10), referrers: top(refs), devices: top(devices), countries: top(countries) },
    usage: { activeUsers: active, totalUsers: members.length, views: [...viewsBy.values()].reduce((a, b) => a + b, 0), signins: signinDay.reduce((a, r) => a + r.n, 0), failedSignins, sections: top(appSections, 10), signinsByDay: days.map((x) => ({ day: x, n: sd.get(x) ?? 0 })) },
    users: members.map((m) => ({ id: m._id, name: m.name, role: m.role, status: m.status, twoFactor: !!m.totp?.enabled, lastSignIn: lastIn.get(m._id)?.toISOString() ?? null, signins: signinsBy.get(m._id) ?? 0, pages: viewsBy.get(m._id) ?? 0, actions: actByMember.get(m._id) ?? 0 })).sort((a, b) => b.actions + b.pages - (a.actions + a.pages)),
    activity: { byDay: days.map((x) => ({ day: x, n: ad.get(x) ?? 0 })), total: auditDay.reduce((a, r) => a + r.n, 0), problems: auditBad, actions: top(auditActions, 10), actors: top(auditActors) },
  };
});
