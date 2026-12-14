import { createServerFn } from "@tanstack/react-start";
import { notifCol } from "../server/push";
import { getRequestHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { db } from "../server/db";
import { audit } from "../server/audit";
import { clientIp, newId, requireMember, who, type MemberDoc } from "../server/session";
import { newToken, sha256 } from "../server/security";
import { clientFor, logActivity, normaliseUrl, visibleClientIds, type ActivityDoc, type ClientDoc } from "../server/records";
import type { ContractDoc } from "../server/contracts";
import type { InvoiceDoc } from "../server/billing";
import type { NotificationDoc } from "../server/reminders";
import { buildTemplate, canonical, copyFrom, phaseTotal, similarity, type Draftable } from "../lib/contracts";
import { PACKAGE_KEYS, PACKAGES, type PackageKey } from "@/lib/pricing";
import { formatKes, MAX_CENTS } from "../lib/money";
import { todayNairobi } from "../lib/renewals";
import { isClientRole } from "../lib/capabilities";

type Cur = Awaited<ReturnType<typeof requireMember>>;
const id = z.string().min(1).max(60);
const pkg = z.enum(PACKAGE_KEYS as [PackageKey, ...PackageKey[]]);
const money = z.number().int().min(0).max(MAX_CENTS);
const body = z.object({
  title: z.string().trim().min(3).max(120), package: pkg,
  party: z.object({ name: z.string().trim().min(2).max(120), address: z.string().trim().max(200) }),
  scope: z.array(z.string().trim().min(1).max(160)).max(30),
  phases: z.array(z.object({ id: z.string().min(1).max(40), name: z.string().trim().min(2).max(100), description: z.string().trim().max(600), amount: money, dueOn: z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]).optional() })).min(1).max(8),
  fees: z.array(z.object({ id: z.string().min(1).max(40), label: z.string().trim().min(2).max(100), kind: z.enum(["once", "monthly", "yearly"]), amount: money.refine((n) => n > 0, "A fee needs an amount") })).max(12),
  terms: z.array(z.object({ heading: z.string().trim().min(2).max(80), body: z.string().trim().min(2).max(1500) })).max(20),
});

/** Staff with contracts.view see contracts for clients in their scope. A client owner sees their own once it has been sent. */
async function reach(cur: Cur) {
  if (isClientRole(cur.me.role)) {
    if (!cur.caps.has("portal.own") || !cur.member.clientId || cur.me.role === "client_viewer" || cur.me.role === "client_billing") throw new Error("You do not have permission to do this.");
    return { ids: [cur.member.clientId], client: true };
  }
  await requireMember("contracts.view");
  return { ids: await visibleClientIds(cur), client: false };
}
const view = (c: ContractDoc, clientName: string) => ({
  id: c._id, clientId: c.clientId, clientName, title: c.title, status: c.status, package: c.package, party: c.party, scope: c.scope, phases: c.phases, fees: c.fees, terms: c.terms,
  total: phaseTotal(c.phases), sentAt: c.sentAt?.toISOString() ?? null, company: c.company ? { name: c.company.name, at: c.company.at.toISOString() } : null,
  signature: c.signature ? { name: c.signature.name, at: c.signature.at.toISOString(), image: c.signature.image, hash: c.signature.hash, ip: c.signature.ip, intact: sha256(canonical(c)) === c.signature.hash } : null,
  updatedAt: c.updatedAt.toISOString(), supersededReason: c.supersededReason ?? "",
  comments: (c.comments ?? []).map((m) => ({ at: m.at.toISOString(), byName: m.byName, fromClient: m.fromClient, text: m.text })),
});
const saved = (d: z.infer<typeof body>): Draftable => ({ ...d, phases: d.phases.map((p) => ({ ...p, status: "pending", progress: 0, liveUrl: "", note: "", invoiceId: null, doneOn: null })) });

async function tell(clientId: string, title: string, text: string, contractId: string) {
  const d = await db();
  const to = await d.collection<MemberDoc>("members").find({ clientId, status: "active" }).toArray();
  if (!to.length) return 0;
  await notifCol(d).insertMany(to.map((m) => ({ _id: newId(), memberId: m._id, title, body: text, link: `/dashboard/contracts/${contractId}`, at: new Date(), readAt: null, key: `contract|${contractId}|${Date.now()}` })));
  return to.length;
}

export const listContracts = createServerFn({ method: "GET" }).handler(async () => {
  const cur = await requireMember();
  const r = await reach(cur), d = await db();
  const f: Record<string, unknown> = r.ids ? { clientId: { $in: r.ids } } : {};
  if (r.client) { f["status"] = { $in: ["sent", "signed", "superseded"] }; f["sentAt"] = { $ne: null }; }
  const rows = await d.collection<ContractDoc>("contracts").find(f).sort({ updatedAt: -1 }).limit(300).toArray();
  const names = new Map((await d.collection<ClientDoc>("clients").find({ _id: { $in: [...new Set(rows.map((x) => x.clientId))] } }, { projection: { name: 1 } }).toArray()).map((c) => [c._id, c.name]));
  return { contracts: rows.map((x) => { const v = view(x, names.get(x.clientId) ?? "Client"); return { id: v.id, title: v.title, clientId: v.clientId, clientName: v.clientName, status: v.status, package: v.package, total: v.total, updatedAt: v.updatedAt, done: v.phases.filter((p) => p.status === "done").length, phases: v.phases.length }; }), can: { edit: cur.caps.has("contracts.edit") && !r.client }, packages: PACKAGE_KEYS.map((k) => ({ key: k, name: PACKAGES[k].name, cents: PACKAGES[k].cents })) };
});

export const getContract = createServerFn({ method: "GET" }).inputValidator(z.object({ id })).handler(async ({ data }) => {
  const cur = await requireMember();
  const r = await reach(cur), d = await db();
  const c = await d.collection<ContractDoc>("contracts").findOne({ _id: data.id });
  if (!c || (r.ids && !r.ids.includes(c.clientId)) || (r.client && c.status === "draft")) throw new Error("Contract not found.");
  const cl = await d.collection<ClientDoc>("clients").findOne({ _id: c.clientId });
  const staff = !r.client && cur.caps.has("contracts.edit");
  return { share: staff && c.share && c.share.expiresAt > new Date() ? { expiresAt: c.share.expiresAt.toISOString(), views: c.share.views } : null, contract: view(c, cl?.name ?? "Client"), can: { edit: staff && c.status === "draft", withdraw: staff && c.status === "sent", send: staff && c.status === "draft", delete: !r.client && cur.caps.has("records.delete"), supersede: staff && (c.status === "sent" || c.status === "signed"), comment: (r.client || staff) && (c.status === "sent" || c.status === "signed"), editParty: r.client && c.status === "sent" && cur.me.role === "client_owner", sign: r.client && c.status === "sent" && cur.me.role === "client_owner", progress: staff, client: r.client }, signerName: cur.me.name };
});

/** Earlier contracts closest to what is wanted, best first, so the sender can copy one and edit it. */
export const nearestContracts = createServerFn({ method: "GET" }).inputValidator(z.object({ clientId: id, package: pkg, total: money.optional() })).handler(async ({ data }) => {
  const cur = await requireMember("contracts.edit");
  await clientFor(cur, data.clientId);
  const ids = await visibleClientIds(cur), d = await db();
  const rows = await d.collection<ContractDoc>("contracts").find(ids ? { clientId: { $in: ids } } : {}).limit(500).toArray();
  const names = new Map((await d.collection<ClientDoc>("clients").find({ _id: { $in: [...new Set(rows.map((x) => x.clientId))] } }, { projection: { name: 1 } }).toArray()).map((c) => [c._id, c.name]));
  const want = { package: data.package, total: data.total ?? PACKAGES[data.package].cents, clientId: data.clientId };
  return rows.map((c) => ({ id: c._id, title: c.title, clientName: names.get(c.clientId) ?? "Client", package: c.package, total: phaseTotal(c.phases), status: c.status, score: similarity(want, { package: c.package, total: phaseTotal(c.phases), clientId: c.clientId, status: c.status }) })).sort((a, b) => b.score - a.score).slice(0, 5);
});

export const createContract = createServerFn({ method: "POST" }).inputValidator(z.object({ clientId: id, package: pkg, copyFromId: id.optional() })).handler(async ({ data }) => {
  const cur = await requireMember("contracts.edit");
  const c = await clientFor(cur, data.clientId), d = await db();
  let draft = buildTemplate(data.package, c.name);
  if (data.copyFromId) {
    const ids = await visibleClientIds(cur);
    const src = await d.collection<ContractDoc>("contracts").findOne({ _id: data.copyFromId, ...(ids ? { clientId: { $in: ids } } : {}) });
    if (!src) throw new Error("Contract not found.");
    draft = copyFrom(src, c.name);
  }
  const _id = crypto.randomUUID(), now = new Date();
  await d.collection<ContractDoc>("contracts").insertOne({ ...draft, _id, clientId: c._id, status: "draft", sentAt: null, sentById: null, company: null, signature: null, createdBy: cur.me.id, createdAt: now, updatedAt: now });
  await audit({ member: who(cur), action: "contract.created", target: `${draft.title} for ${c.name}`, detail: data.copyFromId ? "copied from an earlier contract" : "from the pricing template", ip: clientIp() });
  await logActivity(cur, c._id, "contract", `Contract drafted: ${draft.title}`);
  return { id: _id };
});

export const saveContract = createServerFn({ method: "POST" }).inputValidator(z.object({ id, body })).handler(async ({ data }) => {
  const cur = await requireMember("contracts.edit");
  const col = (await db()).collection<ContractDoc>("contracts"), c = await col.findOne({ _id: data.id });
  if (!c) throw new Error("Contract not found.");
  const cl = await clientFor(cur, c.clientId);
  if (c.status !== "draft") throw new Error("A contract that has been sent cannot be changed. Withdraw it first, or draft a new one.");
  const s = saved(data.body);
  if (phaseTotal(s.phases) > MAX_CENTS) throw new Error("That total is too large.");
  await col.updateOne({ _id: c._id, status: "draft" }, { $set: { ...s, updatedAt: new Date() } });
  await audit({ member: who(cur), action: "contract.saved", target: `${s.title} for ${cl.name}`, detail: formatKes(phaseTotal(s.phases)), ip: clientIp() });
  return { ok: true as const };
});

export const sendContract = createServerFn({ method: "POST" }).inputValidator(z.object({ id })).handler(async ({ data }) => {
  const cur = await requireMember("contracts.edit");
  const col = (await db()).collection<ContractDoc>("contracts"), c = await col.findOne({ _id: data.id });
  if (!c) throw new Error("Contract not found.");
  const cl = await clientFor(cur, c.clientId);
  if (c.status !== "draft") throw new Error("This contract has already been sent.");
  if (phaseTotal(c.phases) <= 0) throw new Error("Give the phases their amounts before sending.");
  const members = await (await db()).collection<MemberDoc>("members").countDocuments({ clientId: c.clientId, status: "active" });
  if (!members) throw new Error("This client has no sign-in yet. Add one under the client's page first, so they can open the contract.");
  const now = new Date();
  await col.updateOne({ _id: c._id, status: "draft" }, { $set: { status: "sent", sentAt: now, sentById: cur.me.id, company: { name: cur.me.name, at: now }, updatedAt: now } });
  await tell(c.clientId, "A contract is waiting for you", `${c.title}. Open it, read it and sign.`, c._id);
  await audit({ member: who(cur), action: "contract.sent", target: `${c.title} for ${cl.name}`, detail: formatKes(phaseTotal(c.phases)), ip: clientIp() });
  await logActivity(cur, c.clientId, "contract", `Contract sent: ${c.title}`);
  return { ok: true as const };
});

export const withdrawContract = createServerFn({ method: "POST" }).inputValidator(z.object({ id })).handler(async ({ data }) => {
  const cur = await requireMember("contracts.edit");
  const col = (await db()).collection<ContractDoc>("contracts"), c = await col.findOne({ _id: data.id });
  if (!c) throw new Error("Contract not found.");
  const cl = await clientFor(cur, c.clientId);
  const r = await col.updateOne({ _id: c._id, status: "sent" }, { $set: { status: "draft", sentAt: null, company: null, updatedAt: new Date() } });
  if (!r.modifiedCount) throw new Error("Only a contract that is sent and not yet signed can be withdrawn.");
  await audit({ member: who(cur), action: "contract.withdrawn", target: `${c.title} for ${cl.name}`, detail: "", ip: clientIp() });
  return { ok: true as const };
});

const PNG = /^data:image\/png;base64,[A-Za-z0-9+/=]+$/;
export const signContract = createServerFn({ method: "POST" }).inputValidator(z.object({ id, name: z.string().trim().min(2).max(100), agree: z.literal(true), image: z.string().max(90000).regex(PNG).optional() })).handler(async ({ data }) => {
  const cur = await requireMember();
  const r = await reach(cur);
  if (!r.client || cur.me.role !== "client_owner") throw new Error("Only the client's owner can sign.");
  const col = (await db()).collection<ContractDoc>("contracts"), c = await col.findOne({ _id: data.id, clientId: cur.member.clientId! });
  if (!c || c.status !== "sent") throw new Error("This contract is not open for signing.");
  const now = new Date(), hash = sha256(canonical(c));
  const sig = { name: data.name, at: now, ip: clientIp(), ua: (getRequestHeader("user-agent") ?? "").slice(0, 200), image: data.image ?? "", hash };
  const res = await col.updateOne({ _id: c._id, status: "sent" }, { $set: { status: "signed", signature: sig, updatedAt: now } });
  if (!res.modifiedCount) throw new Error("This contract is not open for signing.");
  const d = await db(), staff = await d.collection<MemberDoc>("members").find({ _id: { $in: [c.sentById ?? "", c.createdBy] }, status: "active" }).toArray();
  if (staff.length) await notifCol(d).insertMany(staff.map((m) => ({ _id: newId(), memberId: m._id, title: "Contract signed", body: `${data.name} signed ${c.title}.`, link: `/dashboard/contracts/${c._id}`, at: now, readAt: null, key: `signed|${c._id}` })));
  await audit({ member: who(cur), action: "contract.signed", target: c.title, detail: `by ${data.name}`, ip: clientIp() });
  await d.collection<ActivityDoc>("activity").insertOne({ _id: newId(), clientId: c.clientId, at: now, byId: cur.me.id, byName: cur.me.name, kind: "contract", text: `Contract signed by ${data.name}` });
  return { ok: true as const };
});

/** Staff move a phase forward after signing. Every change tells the client; finishing a phase drafts its invoice. */
export const updatePhase = createServerFn({ method: "POST" }).inputValidator(z.object({ id, phaseId: z.string().min(1).max(40), status: z.enum(["pending", "in_progress", "done"]), progress: z.number().int().min(0).max(100), liveUrl: z.string().trim().max(200), note: z.string().trim().max(400) })).handler(async ({ data }) => {
  const cur = await requireMember("contracts.edit");
  const d = await db(), col = d.collection<ContractDoc>("contracts"), c = await col.findOne({ _id: data.id });
  if (!c) throw new Error("Contract not found.");
  const cl = await clientFor(cur, c.clientId);
  if (c.status !== "signed") throw new Error("Phases can be updated once the client has signed.");
  const i = c.phases.findIndex((p) => p.id === data.phaseId);
  if (i < 0) throw new Error("Phase not found.");
  const p = c.phases[i]!, url = normaliseUrl(data.liveUrl);
  const progress = data.status === "done" ? 100 : data.status === "pending" ? 0 : Math.min(data.progress, 99);
  const today = todayNairobi();
  let invoiceId = p.invoiceId;
  if (data.status === "done" && !p.invoiceId && p.amount > 0) {
    invoiceId = crypto.randomUUID();
    const due = new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10), now = new Date();
    await d.collection<InvoiceDoc>("invoices").insertOne({ _id: invoiceId, number: null, clientId: c.clientId, status: "draft", issuedOn: null, dueOn: due, items: [{ description: `${c.title}: ${p.name}`, qty: 1, unit: p.amount }], notes: `Payment for ${p.name} of contract "${c.title}".`, total: p.amount, voidReason: "", createdBy: cur.me.id, createdAt: now, updatedAt: now });
  }
  const next = { ...p, status: data.status, progress, liveUrl: url, note: data.note, invoiceId, doneOn: data.status === "done" ? (p.doneOn ?? today) : null };
  await col.updateOne({ _id: c._id, "phases.id": p.id }, { $set: { "phases.$": next, updatedAt: new Date() } });
  const changed = p.status !== next.status || p.progress !== next.progress || p.liveUrl !== next.liveUrl || p.note !== next.note;
  if (changed) {
    const line = next.status === "done" ? `${p.name} is done.${next.liveUrl ? " See the live link." : ""}` : `${p.name}: ${next.progress}% complete.${next.liveUrl && next.liveUrl !== p.liveUrl ? " A live link is ready." : ""}`;
    await tell(c.clientId, "Project update", line, c._id);
    await logActivity(cur, c.clientId, "contract", `${p.name} set to ${next.status} (${next.progress}%)`);
    await audit({ member: who(cur), action: "contract.phase", target: `${p.name} for ${cl.name}`, detail: `${next.status} ${next.progress}%${invoiceId && !p.invoiceId ? ", draft invoice created" : ""}`, ip: clientIp() });
  }
  return { ok: true as const, invoiceDrafted: !!invoiceId && !p.invoiceId };
});


/** While a contract waits for a signature the client can correct their own details and leave a comment; staff can reply. Neither changes the agreed terms. */
export const addComment = createServerFn({ method: "POST" }).inputValidator(z.object({ id, text: z.string().trim().min(2).max(600), party: z.object({ name: z.string().trim().min(2).max(120), address: z.string().trim().max(200) }).optional() })).handler(async ({ data }) => {
  const cur = await requireMember(), r = await reach(cur);
  const d = await db(), col = d.collection<ContractDoc>("contracts"), c = await col.findOne({ _id: data.id });
  if (!c || (r.ids && !r.ids.includes(c.clientId)) || c.status === "draft") throw new Error("Contract not found.");
  if (!r.client) await requireMember("contracts.edit");
  if (c.status !== "sent" && c.status !== "signed") throw new Error("This contract is closed to comments.");
  const set: Record<string, unknown> = { updatedAt: new Date() };
  if (data.party) {
    if (!r.client || cur.me.role !== "client_owner" || c.status !== "sent") throw new Error("Details can only be changed by the client before signing.");
    set["party"] = data.party;
  }
  await col.updateOne({ _id: c._id }, { $set: set, $push: { comments: { at: new Date(), byName: cur.me.name, fromClient: r.client, text: data.text } } });
  if (r.client) {
    const staff = await d.collection<MemberDoc>("members").find({ _id: { $in: [c.sentById ?? "", c.createdBy] }, status: "active" }).toArray();
    if (staff.length) await notifCol(d).insertMany(staff.map((m) => ({ _id: newId(), memberId: m._id, title: "Comment on a contract", body: `${cur.me.name}: ${data.text.slice(0, 120)}`, link: `/dashboard/contracts/${c._id}`, at: new Date(), readAt: null, key: `cc|${c._id}|${Date.now()}` })));
  } else await tell(c.clientId, "Reply on your contract", data.text.slice(0, 160), c._id);
  await audit({ member: who(cur), action: "contract.comment", target: c.title, detail: data.party ? "details corrected" : "", ip: clientIp() });
  return { ok: true as const };
});

/** Marks a sent or signed contract as replaced. It stays on record and readable; nothing about it changes. */
export const supersedeContract = createServerFn({ method: "POST" }).inputValidator(z.object({ id, reason: z.string().trim().min(3).max(300) })).handler(async ({ data }) => {
  const cur = await requireMember("contracts.edit");
  if (Date.now() - cur.session.recentAuthAt.getTime() > 30 * 60e3) throw new Error("REAUTH");
  const col = (await db()).collection<ContractDoc>("contracts"), c = await col.findOne({ _id: data.id });
  if (!c) throw new Error("Contract not found.");
  const cl = await clientFor(cur, c.clientId);
  const r = await col.updateOne({ _id: c._id, status: { $in: ["sent", "signed"] } }, { $set: { status: "superseded", supersededReason: data.reason, updatedAt: new Date() } });
  if (!r.modifiedCount) throw new Error("Only a sent or signed contract can be replaced.");
  await tell(c.clientId, "Contract replaced", `${c.title} has been replaced. ${data.reason}`, c._id);
  await audit({ member: who(cur), action: "contract.superseded", target: `${c.title} for ${cl.name}`, detail: data.reason, ip: clientIp() });
  await logActivity(cur, c.clientId, "contract", `Contract replaced: ${c.title}`);
  return { ok: true as const };
});

/** Create (or replace) the read-only link for a contract. The link itself is shown once; only its hash is stored. */
export const shareContractLink = createServerFn({ method: "POST" }).inputValidator(z.object({ id, days: z.number().int().min(1).max(90).default(14) })).handler(async ({ data }) => {
  const cur = await requireMember("contracts.edit");
  const col = (await db()).collection<ContractDoc>("contracts"), c = await col.findOne({ _id: data.id });
  if (!c) throw new Error("Contract not found.");
  const cl = await clientFor(cur, c.clientId);
  const token = newToken(24), now = new Date();
  await col.updateOne({ _id: c._id }, { $set: { share: { hash: sha256(token), expiresAt: new Date(now.getTime() + data.days * 86400e3), createdAt: now, byName: cur.me.name, views: 0 } } });
  await audit({ member: who(cur), action: "contract.shared", target: `${c.title} for ${cl.name}`, detail: `read-only link, ${data.days} days`, ip: clientIp() });
  await logActivity(cur, c.clientId, "contract", `Share link created for ${c.title}`);
  return { path: `/share/contract/${token}`, expiresAt: new Date(now.getTime() + data.days * 86400e3).toISOString() };
});

export const revokeContractShare = createServerFn({ method: "POST" }).inputValidator(z.object({ id })).handler(async ({ data }) => {
  const cur = await requireMember("contracts.edit");
  const col = (await db()).collection<ContractDoc>("contracts"), c = await col.findOne({ _id: data.id });
  if (!c) throw new Error("Contract not found.");
  await clientFor(cur, c.clientId);
  await col.updateOne({ _id: c._id }, { $set: { share: null } });
  await audit({ member: who(cur), action: "contract.unshared", target: c.title, ip: clientIp() });
  return { ok: true as const };
});

/** Public, no sign-in: what a person with the link may read. Nothing internal (ids, comments, addresses of staff, signature image). */
export const sharedContract = createServerFn({ method: "GET" }).inputValidator(z.object({ token: z.string().min(20).max(80) })).handler(async ({ data }) => {
  const col = (await db()).collection<ContractDoc>("contracts");
  const c = await col.findOne({ "share.hash": sha256(data.token) });
  if (!c || !c.share || c.share.expiresAt < new Date()) return { found: false as const };
  void col.updateOne({ _id: c._id }, { $inc: { "share.views": 1 } }).catch(() => undefined);
  const cl = await (await db()).collection<ClientDoc>("clients").findOne({ _id: c.clientId }, { projection: { name: 1 } });
  return {
    found: true as const, title: c.title, clientName: cl?.name ?? c.party.name, status: c.status, party: { name: c.party.name }, scope: c.scope,
    phases: c.phases.map((p) => ({ name: p.name, description: p.description, amount: p.amount, dueOn: p.dueOn ?? "" })),
    fees: c.fees.map((f) => ({ label: f.label, kind: f.kind, amount: f.amount })), terms: c.terms, total: phaseTotal(c.phases),
    signedBy: c.signature ? { name: c.signature.name, at: c.signature.at.toISOString() } : null, expiresAt: c.share.expiresAt.toISOString(),
  };
});
