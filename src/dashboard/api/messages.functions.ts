import { createServerFn } from "@tanstack/react-start";
import { notifCol } from "../server/push";
import { z } from "zod";
import { db } from "../server/db";
import { audit } from "../server/audit";
import { getRequestHeader } from "@tanstack/react-start/server";
import { sha256 } from "../server/security";
import { clientIp, customRoles, newId, requireMember, who, type MemberDoc } from "../server/session";
import type { ClientDoc } from "../server/records";
import type { NotificationDoc } from "../server/reminders";
import { isClientRole, resolveCapabilities, roleByKey } from "../lib/capabilities";
import { CHANNELS, CHANNEL_KEYS, CLIENT_CHANNELS, handlersFor, isChannel, threadId, type Channel } from "../lib/messages";

type Cur = Awaited<ReturnType<typeof requireMember>>;
type ThreadDoc = { _id: string; kind: "board" | "dm" | "client"; clientId?: string; channel?: Channel; members?: string[]; lastAt: Date; lastText: string; lastById: string; lastByName: string };
type MsgDoc = { _id: string; threadId: string; at: Date; byId: string; byName: string; side: "company" | "client"; text: string };
type ReadDoc = { _id: string; memberId: string; threadId: string; readAt: Date };

/** Active company members who can answer clients, with what the routing rules need. Administrators are listed separately. */
async function staff() {
  const d = await db(), custom = await customRoles();
  const rows = await d.collection<MemberDoc>("members").find({ status: "active", clientId: null as never }).toArray();
  const all = rows.filter((m) => !isClientRole(m.role));
  const withCaps = all.map((m) => ({ m, caps: resolveCapabilities(roleByKey(m.role, custom), m.extraCaps) }));
  return {
    everyone: all,
    admins: withCaps.filter((x) => x.caps.has("messages.route")).map((x) => x.m._id),
    handlers: withCaps.filter((x) => x.caps.has("messages.clients")).map((x) => ({ id: x.m._id, role: x.m.role, routing: x.m.routing ?? null })),
  };
}
/** Everyone who sees a client's message on a desk: the named or shared handlers, plus owner and administrators. */
async function audienceFor(clientId: string, channel: Channel) {
  const s = await staff();
  return [...new Set([...handlersFor(s.handlers, clientId, channel), ...s.admins])];
}

type Target = { id: string; kind: ThreadDoc["kind"]; title: string; sub: string; clientId?: string; channel?: Channel; other?: { id: string; name: string } };
/** Turns a thread key from the page into a thread this member may use, or refuses. Keys: board, dm:<member>, client:<client>:<desk> (company), desk:<desk> (client). */
async function resolve(cur: Cur, key: string, forSend = false): Promise<Target> {
  const d = await db();
  if (isClientRole(cur.me.role)) {
    const allowed = CLIENT_CHANNELS[cur.me.role] ?? [], cid = cur.member.clientId;
    const ch = key.replace(/^desk:/, "");
    if (!cid || !key.startsWith("desk:") || !isChannel(ch) || !allowed.includes(ch)) throw new Error("Conversation not found.");
    return { id: threadId.client(cid, ch), kind: "client", title: `${CHANNELS[ch]} desk`, sub: "Your message reaches the Webbora team. We reply here.", clientId: cid, channel: ch };
  }
  if (key === "board") return { id: threadId.board, kind: "board", title: "Notice board", sub: "Everyone on the team can read and post here. Clients cannot see it." };
  if (key.startsWith("dm:")) {
    const other = await d.collection<MemberDoc>("members").findOne({ _id: key.slice(3), status: "active" });
    if (!other || isClientRole(other.role) || other._id === cur.me.id) throw new Error("Conversation not found.");
    return { id: threadId.dm(cur.me.id, other._id), kind: "dm", title: other.name, sub: "Only the two of you can read this.", other: { id: other._id, name: other.name } };
  }
  const m = /^client:([^:]+):(\w+)$/.exec(key);
  if (m && isChannel(m[2]!)) {
    const ch = m[2] as Channel, cid = m[1]!;
    if (!cur.caps.has("messages.clients") && !cur.caps.has("messages.route")) throw new Error("You do not have permission to do this.");
    if (!(await audienceFor(cid, ch)).includes(cur.me.id)) throw new Error("Conversation not found.");
    const c = await d.collection<ClientDoc>("clients").findOne({ _id: cid }, { projection: { name: 1 } });
    void forSend;
    return { id: threadId.client(cid, ch), kind: "client", title: c?.name ?? "Client", sub: `${CHANNELS[ch]} desk`, clientId: cid, channel: ch };
  }
  throw new Error("Conversation not found.");
}

const unreadMap = async (memberId: string, threads: ThreadDoc[]) => {
  const reads = new Map((await (await db()).collection<ReadDoc>("chat_reads").find({ memberId, threadId: { $in: threads.map((t) => t._id) } }).toArray()).map((r) => [r.threadId, r.readAt]));
  return (t: ThreadDoc) => t.lastById !== memberId && (!reads.get(t._id) || reads.get(t._id)! < t.lastAt);
};
const prev = (t?: ThreadDoc) => (t ? { lastText: t.lastText.slice(0, 90), lastAt: t.lastAt.toISOString(), lastBy: t.lastByName } : { lastText: "", lastAt: null as string | null, lastBy: "" });

/** The conversation list for the signed-in person: a company user sees the notice board, colleagues and client desks; a client sees the desks they may write to. */
export const chatOverview = createServerFn({ method: "GET" }).handler(async () => {
  const cur = await requireMember();
  const d = await db(), col = d.collection<ThreadDoc>("chat_threads");
  if (isClientRole(cur.me.role)) {
    const allowed = CLIENT_CHANNELS[cur.me.role] ?? [], cid = cur.member.clientId;
    if (!cid || !allowed.length) throw new Error("You do not have permission to do this.");
    const ts = await col.find({ kind: "client", clientId: cid }).toArray(), unread = await unreadMap(cur.me.id, ts);
    return { mode: "client" as const, desks: allowed.map((ch) => { const t = ts.find((x) => x.channel === ch); return { key: `desk:${ch}`, label: CHANNELS[ch], hint: ch === "support" ? "Help with your site or account" : ch === "business" ? "New work, quotes and plans" : "Invoices and payments", unread: t ? unread(t) : false, ...prev(t) }; }), board: null, people: [], clients: [], canRoute: false };
  }
  const s = await staff(), me = cur.me.id;
  const ids = [threadId.board, ...s.everyone.filter((m) => m._id !== me).map((m) => threadId.dm(me, m._id))];
  const base = await col.find({ _id: { $in: ids } }).toArray();
  const cts = (await col.find({ kind: "client" }).sort({ lastAt: -1 }).limit(400).toArray());
  const seen: ThreadDoc[] = [];
  for (const t of cts) if (t.clientId && t.channel && (cur.caps.has("messages.route") || (cur.caps.has("messages.clients") && handlersFor(s.handlers, t.clientId, t.channel).includes(me)))) seen.push(t);
  const unread = await unreadMap(me, [...base, ...seen]);
  const names = new Map((await d.collection<ClientDoc>("clients").find({ _id: { $in: [...new Set(seen.map((t) => t.clientId!))] } }, { projection: { name: 1 } }).toArray()).map((c) => [c._id, c.name]));
  const roles = await customRoles();
  const bt = base.find((t) => t._id === threadId.board);
  return {
    mode: "company" as const, desks: [],
    board: { key: "board", unread: bt ? unread(bt) : false, ...prev(bt) },
    people: s.everyone.filter((m) => m._id !== me).map((m) => { const t = base.find((x) => x._id === threadId.dm(me, m._id)); return { key: `dm:${m._id}`, id: m._id, name: m.name, roleName: roleByKey(m.role, roles)?.name ?? m.role, unread: t ? unread(t) : false, ...prev(t) }; }).sort((a, b) => (b.lastAt ?? "").localeCompare(a.lastAt ?? "") || a.name.localeCompare(b.name)),
    clients: seen.map((t) => ({ key: `client:${t.clientId}:${t.channel}`, clientName: names.get(t.clientId!) ?? "Client", channel: CHANNELS[t.channel!], unread: unread(t), ...prev(t) })),
    canRoute: cur.caps.has("messages.route"),
  };
});

/** How many conversations have something new for this person. Used for the badge in the menu. */
export const chatUnread = createServerFn({ method: "GET" }).handler(async () => {
  const cur = await requireMember();
  const d = await db(), col = d.collection<ThreadDoc>("chat_threads"), me = cur.me.id;
  let ts: ThreadDoc[];
  if (isClientRole(cur.me.role)) ts = cur.member.clientId ? await col.find({ kind: "client", clientId: cur.member.clientId }).toArray() : [];
  else {
    const s = await staff();
    ts = [...(await col.find({ $or: [{ _id: "board" }, { _id: { $regex: `^dm:.*${me}` } }] }).toArray()).filter((t) => t._id === "board" || t.members?.includes(me))];
    for (const t of await col.find({ kind: "client" }).limit(400).toArray()) if (t.clientId && t.channel && (cur.caps.has("messages.route") || (cur.caps.has("messages.clients") && handlersFor(s.handlers, t.clientId, t.channel).includes(me)))) ts.push(t);
  }
  const unread = await unreadMap(me, ts);
  let extra = 0;
  if (!isClientRole(cur.me.role) && (cur.caps.has("messages.route") || cur.caps.has("messages.clients"))) {
    const s = await staff();
    extra = (await d.collection<EnquiryDoc>("enquiries").find({ status: "new" }).limit(300).toArray()).filter((r) => cur.caps.has("messages.route") || handlersFor(s.handlers, "", r.desk).includes(me)).length;
  }
  return { count: ts.filter(unread).length + extra };
});

export const chatMessages = createServerFn({ method: "GET" }).inputValidator(z.object({ key: z.string().min(1).max(120) })).handler(async ({ data }) => {
  const cur = await requireMember();
  const t = await resolve(cur, data.key), d = await db();
  const rows = await d.collection<MsgDoc>("chat_messages").find({ threadId: t.id }).sort({ at: -1 }).limit(200).toArray();
  await d.collection<ReadDoc>("chat_reads").updateOne({ _id: `${cur.me.id}|${t.id}` }, { $set: { memberId: cur.me.id, threadId: t.id, readAt: new Date() } }, { upsert: true });
  return { title: t.title, sub: t.sub, kind: t.kind, messages: rows.reverse().map((m) => ({ id: m._id, at: m.at.toISOString(), by: m.byName, side: m.side, text: m.text, mine: m.byId === cur.me.id })) };
});

async function notify(to: string[], title: string, body: string, link: string, key: string) {
  if (!to.length) return;
  const col = notifCol(await db()), find = (await db()).collection<NotificationDoc>("notifications");
  for (const memberId of to) {
    if (await find.findOne({ memberId, key, readAt: null })) continue; // one unread alert per conversation is enough
    await col.insertOne({ _id: newId(), memberId, title, body: body.slice(0, 140), link, at: new Date(), readAt: null, key });
  }
}

async function deliver(cur: Awaited<ReturnType<typeof requireMember>>, key: string, text: string) {
  const data = { key, text };
  if (isClientRole(cur.me.role) && !(CLIENT_CHANNELS[cur.me.role] ?? []).length) throw new Error("Your sign-in can read but not write messages.");
  const t = await resolve(cur, data.key, true), d = await db(), now = new Date();
  if ((await d.collection<MsgDoc>("chat_messages").countDocuments({ byId: cur.me.id, at: { $gt: new Date(now.getTime() - 60_000) } })) >= 20) throw new Error("You are sending messages very fast. Wait a moment.");
  const side = isClientRole(cur.me.role) ? "client" : "company";
  await d.collection<MsgDoc>("chat_messages").insertOne({ _id: newId(), threadId: t.id, at: now, byId: cur.me.id, byName: cur.me.name, side, text: data.text });
  await d.collection<ThreadDoc>("chat_threads").updateOne({ _id: t.id }, { $set: { kind: t.kind, ...(t.clientId ? { clientId: t.clientId } : {}), ...(t.channel ? { channel: t.channel } : {}), ...(t.kind === "dm" ? { members: [cur.me.id, t.other!.id] } : {}), lastAt: now, lastText: data.text, lastById: cur.me.id, lastByName: cur.me.name } }, { upsert: true });
  await d.collection<ReadDoc>("chat_reads").updateOne({ _id: `${cur.me.id}|${t.id}` }, { $set: { memberId: cur.me.id, threadId: t.id, readAt: now } }, { upsert: true });
  if (t.kind === "dm") await notify([t.other!.id], `Message from ${cur.me.name}`, data.text, `/dashboard/messages?c=${encodeURIComponent(`dm:${cur.me.id}`)}`, `chat|${t.id}`);
  else if (t.kind === "client" && side === "client") {
    const cl = await d.collection<ClientDoc>("clients").findOne({ _id: t.clientId! }, { projection: { name: 1 } });
    await notify((await audienceFor(t.clientId!, t.channel!)).filter((x) => x !== cur.me.id), `${CHANNELS[t.channel!]} message from ${cl?.name ?? "a client"}`, data.text, `/dashboard/messages?c=${encodeURIComponent(`client:${t.clientId}:${t.channel}`)}`, `chat|${t.id}`);
  } else if (t.kind === "client") {
    const people = await d.collection<MemberDoc>("members").find({ clientId: t.clientId!, status: "active" }).toArray();
    await notify(people.filter((p) => (CLIENT_CHANNELS[p.role] ?? []).includes(t.channel!)).map((p) => p._id), `Reply from Webbora (${CHANNELS[t.channel!]})`, data.text, `/dashboard/messages?c=${encodeURIComponent(`desk:${t.channel}`)}`, `chat|${t.id}`);
  }
  return { ok: true as const };
}
export const sendMessage = createServerFn({ method: "POST" }).inputValidator(z.object({ key: z.string().min(1).max(120), text: z.string().trim().min(1, "Write a message first.").max(2000) })).handler(async ({ data }) => deliver(await requireMember(), data.key, data.text));

/** Owner and administrators choose which desks a person covers and which clients they answer. null means the default for their role. */
export const getRouting = createServerFn({ method: "GET" }).inputValidator(z.object({ memberId: z.string().min(1).max(60) })).handler(async ({ data }) => {
  await requireMember("messages.route");
  const m = await (await db()).collection<MemberDoc>("members").findOne({ _id: data.memberId });
  if (!m || isClientRole(m.role)) throw new Error("Member not found.");
  const { channelsOf } = await import("../lib/messages");
  return { channels: m.routing?.channels ?? null, clients: m.routing?.clients ?? null, effective: channelsOf(m.role, m.routing) };
});
export const setRouting = createServerFn({ method: "POST" }).inputValidator(z.object({ memberId: z.string().min(1).max(60), channels: z.array(z.enum(CHANNEL_KEYS as [Channel, ...Channel[]])).nullable(), clients: z.array(z.string().max(60)).max(500).nullable() })).handler(async ({ data }) => {
  const cur = await requireMember("messages.route");
  const d = await db(), m = await d.collection<MemberDoc>("members").findOne({ _id: data.memberId });
  if (!m || isClientRole(m.role)) throw new Error("Member not found.");
  if (data.clients && data.clients.length) {
    const n = await d.collection<ClientDoc>("clients").countDocuments({ _id: { $in: data.clients } });
    if (n !== new Set(data.clients).size) throw new Error("One of those clients does not exist.");
  }
  const routing = data.channels === null && data.clients === null ? null : { channels: data.channels, clients: data.clients && data.clients.length ? data.clients : null };
  await d.collection<MemberDoc>("members").updateOne({ _id: m._id }, { $set: { routing } });
  await audit({ member: who(cur), action: "messages.routing", target: m.email, detail: routing ? `desks ${routing.channels?.join("/") ?? "default"}; clients ${routing.clients ? routing.clients.length : "all"}` : "default", ip: clientIp() });
  return { ok: true as const };
});



/* ---------- Website enquiries: the public chat on the marketing site saves here ---------- */
type EnquiryDoc = { _id: string; at: Date; name: string; contact: string; message: string; desk: Channel; path: string; ipHash: string; status: "new" | "done"; doneBy: string | null; doneAt: Date | null };
const seesEnquiry = (cur: Cur) => cur.caps.has("messages.route") || cur.caps.has("messages.clients");

/** Public. A visitor sends their chat to the team. No sign-in, so it is limited and checked. */
export const submitEnquiry = createServerFn({ method: "POST" }).inputValidator(z.object({
  name: z.string().trim().max(80).default(""), contact: z.string().trim().min(5, "Add a phone number or email so we can reply.").max(120),
  message: z.string().trim().min(2, "Write a message first.").max(2000), desk: z.enum(["support", "business", "finance"]).default("business"),
  path: z.string().max(200).default("/contact"), website: z.string().max(200).optional(),
})).handler(async ({ data }) => {
  if (data.website) return { ok: true as const }; // hidden field filled in: a bot. Pretend it worked.
  if (!/^[+\d][\d\s().-]{6,}$/.test(data.contact) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.contact)) throw new Error("Enter a valid phone number or email so we can reply.");
  const d = await db(), col = d.collection<EnquiryDoc>("enquiries"), now = new Date();
  await col.createIndex({ at: -1 }); await col.createIndex({ ipHash: 1, at: -1 });
  const ipHash = sha256(`enq|${clientIp()}|${getRequestHeader("user-agent") ?? ""}`).slice(0, 24);
  if ((await col.countDocuments({ ipHash, at: { $gt: new Date(now.getTime() - 3600_000) } })) >= 5) throw new Error("You have sent several messages already. Please wait a while or use WhatsApp.");
  const id = newId();
  await col.insertOne({ _id: id, at: now, name: data.name, contact: data.contact, message: data.message, desk: data.desk, path: data.path, ipHash, status: "new", doneBy: null, doneAt: null });
  const s = await staff();
  const to = [...new Set([...handlersFor(s.handlers, "", data.desk), ...s.admins])];
  await notify(to, `Website enquiry (${CHANNELS[data.desk]})`, `${data.name || "A visitor"}: ${data.message}`, "/dashboard/messages?c=enquiries", `enq|${data.desk}`);
  return { ok: true as const };
});

export const listEnquiries = createServerFn({ method: "GET" }).handler(async () => {
  const cur = await requireMember();
  if (isClientRole(cur.me.role) || !seesEnquiry(cur)) throw new Error("You do not have permission to do this.");
  const d = await db(), s = await staff();
  const rows = await d.collection<EnquiryDoc>("enquiries").find({}).sort({ at: -1 }).limit(300).toArray();
  const mine = rows.filter((r) => cur.caps.has("messages.route") || handlersFor(s.handlers, "", r.desk).includes(cur.me.id));
  return mine.map((r) => ({ id: r._id, at: r.at.toISOString(), name: r.name, contact: r.contact, message: r.message, desk: CHANNELS[r.desk], path: r.path, status: r.status, doneBy: r.doneBy }));
});

export const setEnquiryStatus = createServerFn({ method: "POST" }).inputValidator(z.object({ id: z.string().max(60), status: z.enum(["new", "done"]) })).handler(async ({ data }) => {
  const cur = await requireMember();
  if (isClientRole(cur.me.role) || !seesEnquiry(cur)) throw new Error("You do not have permission to do this.");
  const col = (await db()).collection<EnquiryDoc>("enquiries"), e = await col.findOne({ _id: data.id });
  if (!e) throw new Error("Enquiry not found.");
  const s = await staff();
  if (!cur.caps.has("messages.route") && !handlersFor(s.handlers, "", e.desk).includes(cur.me.id)) throw new Error("Conversation not found.");
  await col.updateOne({ _id: e._id }, { $set: data.status === "done" ? { status: "done", doneBy: cur.me.name, doneAt: new Date() } : { status: "new", doneBy: null, doneAt: null } });
  return { ok: true as const };
});


/** Give people access to a client and tell them about it: a direct message to each (and optionally the notice board) with a link to the record. */
export const shareClient = createServerFn({ method: "POST" }).inputValidator(z.object({
  clientId: z.string().min(1).max(60), memberIds: z.array(z.string().max(60)).max(30), toBoard: z.boolean().default(false), note: z.string().trim().max(600).default(""), projectName: z.string().trim().max(120).default(""),
})).handler(async ({ data }) => {
  const cur = await requireMember("clients.edit");
  return doShare(cur, data);
});

async function doShare(cur: Awaited<ReturnType<typeof requireMember>>, data: { clientId: string; memberIds: string[]; toBoard: boolean; note: string; projectName: string }) {
  const { clientFor } = await import("../server/records");
  const c = await clientFor(cur, data.clientId), d = await db();
  const people = (await d.collection<MemberDoc>("members").find({ _id: { $in: data.memberIds }, status: "active" }).toArray()).filter((m) => !isClientRole(m.role));
  if (people.length) await d.collection<ClientDoc>("clients").updateOne({ _id: c._id }, { $addToSet: { assignedTo: { $each: people.map((m) => m._id) } }, $set: { updatedAt: new Date() } });
  const host = getRequestHeader("x-forwarded-host") ?? getRequestHeader("host") ?? "", link = host ? `https://${host}/dashboard/clients/${c._id}` : `/dashboard/clients/${c._id}`;
  const text = `${data.projectName ? `Project "${data.projectName}" for ${c.name}` : `Client ${c.name}`} has been shared with you.${data.note ? `\n${data.note}` : ""}\n${link}`;
  let sent = 0;
  for (const m of people) { if (m._id === cur.me.id) continue; try { await deliver(cur, `dm:${m._id}`, text); sent++; } catch { /* skip someone we cannot message */ } }
  if (data.toBoard) await deliver(cur, "board", text);
  await audit({ member: who(cur), action: "client.shared", target: c.name, detail: `${people.map((m) => m.name).join(", ") || "board only"}${data.toBoard ? " + notice board" : ""}`, ip: clientIp() });
  return { shared: people.length, messaged: sent };
}
