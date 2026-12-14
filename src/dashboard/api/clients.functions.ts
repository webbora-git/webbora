import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { db } from "../server/db";
import { audit } from "../server/audit";
import { clientIp, newId, requireMember, who, type MemberDoc } from "../server/session";
import { ALLOWED_FILE, MAX_FILE, clientFor, clientScope, escapeRe, logActivity, normaliseUrl, visibleClientIds, type ActivityDoc, type ClientDoc, type ContactDoc, type FileDoc, type NoteDoc, type ProjectDoc, type SiteDoc } from "../server/records";

/** MongoDB hands binary back as a Binary wrapper; read its bytes whichever form arrives. */
function rawBytes(b: unknown): Uint8Array {
  if (b instanceof Uint8Array) return b;
  const x = b as { buffer: Uint8Array; position?: number };
  return x.buffer.subarray(0, x.position ?? x.buffer.length);
}
const iso = (d: Date) => d.toISOString();
const s = (max: number) => z.string().trim().max(max);
const email = z.union([z.literal(""), z.string().trim().toLowerCase().email().max(200)]);
const id = z.string().min(1).max(60);

const clientOut = (c: ClientDoc, names: Map<string, string>) => ({ id: c._id, name: c.name, kind: c.kind, status: c.status, email: c.email, phone: c.phone, address: c.address, website: c.website, regNo: c.regNo ?? "", kraPin: c.kraPin ?? "", industry: c.industry ?? "", assignedTo: c.assignedTo, assignedNames: c.assignedTo.map((a) => names.get(a) ?? "Former member"), updatedAt: iso(c.updatedAt), createdAt: iso(c.createdAt) });
async function memberNames() {
  const rows = await (await db()).collection<MemberDoc>("members").find({}, { projection: { name: 1 } }).toArray();
  return new Map(rows.map((m) => [m._id, m.name]));
}

export const listClients = createServerFn({ method: "GET" })
  .inputValidator(z.object({ q: s(80).optional(), status: z.enum(["lead", "active", "paused", "closed"]).optional() }).default({}))
  .handler(async ({ data }) => {
    const cur = await requireMember("clients.view");
    const d = await db();
    const f: Record<string, unknown>[] = [clientScope(cur)];
    if (data.status) f.push({ status: data.status });
    if (data.q) { const r = { $regex: escapeRe(data.q), $options: "i" }; f.push({ $or: [{ name: r }, { email: r }, { phone: r }, { website: r }, { kraPin: r }, { regNo: r }] }); }
    const rows = await d.collection<ClientDoc>("clients").find({ $and: f }).sort({ name: 1 }).limit(500).toArray();
    const ids = rows.map((r) => r._id);
    const sitesOk = cur.caps.has("sites.view");
    const [sites, projects] = sitesOk ? await Promise.all([
      d.collection("sites").aggregate<{ _id: string; n: number }>([{ $match: { clientId: { $in: ids } } }, { $group: { _id: "$clientId", n: { $sum: 1 } } }]).toArray(),
      d.collection("projects").aggregate<{ _id: string; n: number }>([{ $match: { clientId: { $in: ids } } }, { $group: { _id: "$clientId", n: { $sum: 1 } } }]).toArray(),
    ]) : [[], []];
    const sn = new Map(sites.map((x) => [x._id, x.n])), pn = new Map(projects.map((x) => [x._id, x.n]));
    const names = await memberNames();
    return { clients: rows.map((c) => ({ ...clientOut(c, names), sites: sn.get(c._id) ?? 0, projects: pn.get(c._id) ?? 0 })) };
  });

export const assignableMembers = createServerFn({ method: "GET" }).handler(async () => {
  await requireMember("clients.edit");
  const rows = await (await db()).collection<MemberDoc>("members").find({ status: "active", role: { $not: /^client_/ } }, { projection: { name: 1, role: 1 } }).sort({ name: 1 }).toArray();
  return { members: rows.map((m) => ({ id: m._id, name: m.name })) };
});

export const getClient = createServerFn({ method: "GET" }).inputValidator(z.object({ id })).handler(async ({ data }) => {
  const cur = await requireMember("clients.view");
  const c = await clientFor(cur, data.id);
  const d = await db();
  const sitesOk = cur.caps.has("sites.view");
  const [contacts, projects, sites, notes, files, activity, names] = await Promise.all([
    d.collection<ContactDoc>("contacts").find({ clientId: c._id }).sort({ primary: -1, name: 1 }).toArray(),
    sitesOk ? d.collection<ProjectDoc>("projects").find({ clientId: c._id }).sort({ createdAt: -1 }).toArray() : [],
    sitesOk ? d.collection<SiteDoc>("sites").find({ clientId: c._id }).sort({ createdAt: -1 }).toArray() : [],
    d.collection<NoteDoc>("notes").find({ clientId: c._id }).sort({ at: -1 }).limit(100).toArray(),
    d.collection<FileDoc>("files").find({ clientId: c._id }, { projection: { data: 0 } }).sort({ at: -1 }).toArray(),
    d.collection<ActivityDoc>("activity").find({ clientId: c._id }).sort({ at: -1 }).limit(100).toArray(),
    memberNames(),
  ]);
  return {
    client: clientOut(c, names),
    contacts: contacts.map((x) => ({ id: x._id, name: x.name, role: x.role, email: x.email, phone: x.phone, morePhones: x.morePhones ?? [], moreEmails: x.moreEmails ?? [], primary: x.primary, archived: x.archived })),
    projects: projects.map((p) => ({ id: p._id, name: p.name, status: p.status, summary: p.summary, startsOn: p.startsOn, dueOn: p.dueOn })),
    sites: sites.map((x) => ({ id: x._id, name: x.name, url: x.url, status: x.status, stack: x.stack, projectId: x.projectId })),
    notes: notes.map((n) => ({ id: n._id, text: n.text, authorName: n.authorName, projectId: n.projectId, at: iso(n.at) })),
    files: files.map((f) => ({ id: f._id, name: f.name, type: f.type, size: f.size, byName: f.byName, at: iso(f.at), shared: !!f.shared })),
    timeline: activity.map((a) => ({ id: a._id, kind: a.kind, text: a.text, byName: a.byName, at: iso(a.at) })),
    canEdit: cur.caps.has("clients.edit"), canEditSites: cur.caps.has("sites.edit"), canSeeSites: sitesOk, canSeeRenewals: cur.caps.has("domains.view") || cur.caps.has("hosting.view") || cur.caps.has("reminders.view"),
  };
});

export const saveClient = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: id.optional(), name: s(120).min(2), kind: z.enum(["company", "individual"]), status: z.enum(["lead", "active", "paused", "closed"]), email, phone: s(40), address: s(300), website: s(200), regNo: s(60).default(""), kraPin: s(20).default(""), industry: s(80).default(""), assignedTo: z.array(id).max(30) }))
  .handler(async ({ data }) => {
    const cur = await requireMember("clients.edit");
    const d = await db(), col = d.collection<ClientDoc>("clients");
    const website = data.website ? normaliseUrl(data.website) : "";
    const valid = new Set((await d.collection<MemberDoc>("members").find({ _id: { $in: data.assignedTo } }, { projection: { _id: 1 } }).toArray()).map((m) => m._id));
    const assignedTo = data.assignedTo.filter((a) => valid.has(a));
    if (cur.role?.scope !== "everything" && !data.id && !assignedTo.includes(cur.me.id)) assignedTo.push(cur.me.id);
    const dup = await col.findOne({ name: { $regex: `^${escapeRe(data.name)}$`, $options: "i" }, ...(data.id ? { _id: { $ne: data.id } } : {}) });
    if (dup) throw new Error("A client with that name already exists.");
    const fields = { name: data.name, kind: data.kind, status: data.status, email: data.email, phone: data.phone, address: data.address, website, regNo: data.regNo, kraPin: data.kraPin.toUpperCase(), industry: data.industry, assignedTo };
    if (data.id) {
      const before = await clientFor(cur, data.id);
      await col.updateOne({ _id: before._id }, { $set: { ...fields, updatedAt: new Date() } });
      const changed = (["name", "kind", "status", "email", "phone", "address", "website", "regNo", "kraPin", "industry"] as const).filter((k) => (before[k] ?? "") !== fields[k]);
      if (before.assignedTo.join() !== assignedTo.join()) changed.push("assignedTo" as never);
      await audit({ member: who(cur), action: "client.updated", target: data.name, detail: changed.join(", "), ip: clientIp() });
      if (changed.length) await logActivity(cur, before._id, "client", before.status !== data.status ? `Status changed from ${before.status} to ${data.status}` : `Details updated: ${changed.join(", ")}`);
      return { id: before._id };
    }
    const _id = newId(), now = new Date();
    await col.insertOne({ _id, ...fields, createdBy: cur.me.id, createdAt: now, updatedAt: now });
    await audit({ member: who(cur), action: "client.created", target: data.name, ip: clientIp() });
    await logActivity(cur, _id, "client", "Client created");
    return { id: _id };
  });

export const saveContact = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: id.optional(), clientId: id, name: s(100).min(2), role: s(80), email, phone: s(40), morePhones: z.array(s(40)).max(6).default([]), moreEmails: z.array(email).max(6).default([]), primary: z.boolean(), archived: z.boolean().default(false) }))
  .handler(async ({ data }) => {
    const cur = await requireMember("clients.edit");
    const c = await clientFor(cur, data.clientId);
    const col = (await db()).collection<ContactDoc>("contacts");
    const fields = { name: data.name, role: data.role, email: data.email, phone: data.phone, morePhones: data.morePhones.filter(Boolean), moreEmails: data.moreEmails.filter(Boolean), primary: data.primary && !data.archived, archived: data.archived };
    if (fields.primary) await col.updateMany({ clientId: c._id }, { $set: { primary: false } });
    if (data.id) {
      const r = await col.updateOne({ _id: data.id, clientId: c._id }, { $set: fields });
      if (!r.matchedCount) throw new Error("Contact not found.");
    } else await col.insertOne({ _id: newId(), clientId: c._id, ...fields, createdAt: new Date() });
    await audit({ member: who(cur), action: data.id ? "contact.updated" : "contact.created", target: `${data.name} at ${c.name}`, ip: clientIp() });
    await logActivity(cur, c._id, "contact", data.archived ? `Contact ${data.name} archived` : data.id ? `Contact ${data.name} updated` : `Contact ${data.name} added`);
    return { ok: true as const };
  });

export const saveProject = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: id.optional(), clientId: id, name: s(120).min(2), status: z.enum(["planned", "active", "on_hold", "done"]), summary: s(1000), startsOn: z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]), dueOn: z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]) }))
  .handler(async ({ data }) => {
    const cur = await requireMember("sites.edit");
    const c = await clientFor(cur, data.clientId);
    const col = (await db()).collection<ProjectDoc>("projects"), now = new Date();
    const fields = { name: data.name, status: data.status, summary: data.summary, startsOn: data.startsOn, dueOn: data.dueOn };
    if (data.id) {
      const r = await col.updateOne({ _id: data.id, clientId: c._id }, { $set: { ...fields, updatedAt: now } });
      if (!r.matchedCount) throw new Error("Project not found.");
    } else await col.insertOne({ _id: newId(), clientId: c._id, ...fields, createdAt: now, updatedAt: now });
    await audit({ member: who(cur), action: data.id ? "project.updated" : "project.created", target: `${data.name} for ${c.name}`, ip: clientIp() });
    await logActivity(cur, c._id, "project", `Project ${data.name} ${data.id ? `updated (${data.status})` : "created"}`);
    return { ok: true as const };
  });

export const saveSite = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: id.optional(), clientId: id, projectId: id.nullable(), name: s(120).min(2), url: s(200), status: z.enum(["building", "live", "paused", "retired"]), stack: s(120) }))
  .handler(async ({ data }) => {
    const cur = await requireMember("sites.edit");
    const c = await clientFor(cur, data.clientId);
    const d = await db(), col = d.collection<SiteDoc>("sites"), now = new Date();
    if (data.projectId && !(await d.collection<ProjectDoc>("projects").findOne({ _id: data.projectId, clientId: c._id }))) throw new Error("That project does not belong to this client.");
    const fields = { name: data.name, url: data.url ? normaliseUrl(data.url) : "", status: data.status, stack: data.stack, projectId: data.projectId };
    if (data.id) {
      const r = await col.updateOne({ _id: data.id, clientId: c._id }, { $set: { ...fields, updatedAt: now } });
      if (!r.matchedCount) throw new Error("Site not found.");
    } else await col.insertOne({ _id: newId(), clientId: c._id, ...fields, createdAt: now, updatedAt: now });
    await audit({ member: who(cur), action: data.id ? "site.updated" : "site.created", target: `${data.name} for ${c.name}`, ip: clientIp() });
    await logActivity(cur, c._id, "site", `Site ${data.name} ${data.id ? `updated (${data.status})` : "added"}`);
    return { ok: true as const };
  });

/** Notes are append-only: they can be added, never edited or removed. */
export const addNote = createServerFn({ method: "POST" })
  .inputValidator(z.object({ clientId: id, projectId: id.nullable().default(null), text: s(4000).min(1) }))
  .handler(async ({ data }) => {
    const cur = await requireMember("clients.view");
    const c = await clientFor(cur, data.clientId);
    await (await db()).collection<NoteDoc>("notes").insertOne({ _id: newId(), clientId: c._id, projectId: data.projectId, text: data.text, authorId: cur.me.id, authorName: cur.me.name, at: new Date() });
    await audit({ member: who(cur), action: "note.added", target: c.name, ip: clientIp() });
    await logActivity(cur, c._id, "note", "Note added");
    return { ok: true as const };
  });

export const uploadFile = createServerFn({ method: "POST" })
  .inputValidator(z.object({ clientId: id, projectId: id.nullable().default(null), name: s(160).min(1), type: s(120), base64: z.string().max(Math.ceil((MAX_FILE * 4) / 3) + 8), shared: z.boolean().default(false) }))
  .handler(async ({ data }) => {
    const cur = await requireMember();
    if (!cur.caps.has("clients.edit") && !cur.caps.has("sites.edit")) throw new Error("You do not have permission to do this.");
    const c = await clientFor(cur, data.clientId);
    if (!ALLOWED_FILE.test(data.type)) throw new Error("That file type is not allowed. Use PDF, images, text, CSV, Office files or ZIP.");
    const buf = Buffer.from(data.base64, "base64");
    if (!buf.length) throw new Error("The file is empty.");
    if (buf.length > MAX_FILE) throw new Error("Files can be up to 3 MB.");
    await (await db()).collection<FileDoc>("files").insertOne({ _id: newId(), clientId: c._id, projectId: data.projectId, name: data.name.replace(/[\\/\0]/g, "_"), type: data.type, size: buf.length, data: buf, byId: cur.me.id, byName: cur.me.name, at: new Date(), shared: data.shared });
    await audit({ member: who(cur), action: "file.uploaded", target: `${data.name} for ${c.name}`, ip: clientIp() });
    await logActivity(cur, c._id, "file", `File ${data.name} attached`);
    return { ok: true as const };
  });

export const downloadFile = createServerFn({ method: "GET" }).inputValidator(z.object({ id })).handler(async ({ data }) => {
  const cur = await requireMember("clients.view");
  const f = await (await db()).collection<FileDoc>("files").findOne({ _id: data.id });
  if (!f) throw new Error("File not found.");
  const c = await clientFor(cur, f.clientId).catch(() => { throw new Error("File not found."); });
  await audit({ member: who(cur), action: "file.downloaded", target: `${f.name} of ${c.name}`, ip: clientIp() });
  return { name: f.name, type: f.type, base64: Buffer.from(rawBytes(f.data)).toString("base64") };
});

export const searchAll = createServerFn({ method: "GET" }).inputValidator(z.object({ q: s(80).min(2) })).handler(async ({ data }) => {
  const cur = await requireMember("clients.view");
  const d = await db(), r = { $regex: escapeRe(data.q), $options: "i" };
  const ids = await visibleClientIds(cur);
  const scope = ids ? { clientId: { $in: ids } } : {};
  const sitesOk = cur.caps.has("sites.view");
  const [clients, contacts, projects, sites] = await Promise.all([
    d.collection<ClientDoc>("clients").find({ $and: [clientScope(cur), { $or: [{ name: r }, { email: r }, { phone: r }, { website: r }] }] }).limit(8).toArray(),
    d.collection<ContactDoc>("contacts").find({ ...scope, $or: [{ name: r }, { email: r }, { phone: r }, { morePhones: r }, { moreEmails: r }] }).limit(8).toArray(),
    sitesOk ? d.collection<ProjectDoc>("projects").find({ ...scope, $or: [{ name: r }, { summary: r }] }).limit(8).toArray() : [],
    sitesOk ? d.collection<SiteDoc>("sites").find({ ...scope, $or: [{ name: r }, { url: r }] }).limit(8).toArray() : [],
  ]);
  const cn = new Map((await d.collection<ClientDoc>("clients").find({ _id: { $in: [...new Set([...contacts, ...projects, ...sites].map((x) => x.clientId))] } }, { projection: { name: 1 } }).toArray()).map((c) => [c._id, c.name]));
  return { hits: [
    ...clients.map((c) => ({ kind: "Client", title: c.name, sub: c.email || c.phone, clientId: c._id })),
    ...contacts.map((c) => ({ kind: "Contact", title: c.name, sub: `${c.role || c.email} · ${cn.get(c.clientId) ?? ""}`, clientId: c.clientId })),
    ...projects.map((p) => ({ kind: "Project", title: p.name, sub: cn.get(p.clientId) ?? "", clientId: p.clientId })),
    ...sites.map((x) => ({ kind: "Site", title: x.name, sub: `${x.url} · ${cn.get(x.clientId) ?? ""}`, clientId: x.clientId })),
  ] };
});


/** Staff choose which files the client can see in their own dashboard. */
export const setFileShared = createServerFn({ method: "POST" }).inputValidator(z.object({ id, shared: z.boolean() })).handler(async ({ data }) => {
  const cur = await requireMember();
  if (!cur.caps.has("clients.edit") && !cur.caps.has("sites.edit")) throw new Error("You do not have permission to do this.");
  const col = (await db()).collection<FileDoc>("files"), f = await col.findOne({ _id: data.id }, { projection: { data: 0 } });
  if (!f) throw new Error("File not found.");
  const c = await clientFor(cur, f.clientId).catch(() => { throw new Error("File not found."); });
  await col.updateOne({ _id: f._id }, { $set: { shared: data.shared } });
  await audit({ member: who(cur), action: data.shared ? "file.shared" : "file.unshared", target: `${f.name} of ${c.name}`, ip: clientIp() });
  return { ok: true as const };
});

/** What a client sees: only files staff have shared with them. */
async function portalClient() {
  const cur = await requireMember("portal.own");
  if (!cur.member.clientId) throw new Error("You do not have permission to do this.");
  return { cur, clientId: cur.member.clientId };
}
export const portalFiles = createServerFn({ method: "GET" }).handler(async () => {
  const { clientId } = await portalClient();
  const rows = await (await db()).collection<FileDoc>("files").find({ clientId, shared: true }, { projection: { data: 0 } }).sort({ at: -1 }).limit(200).toArray();
  return rows.map((f) => ({ id: f._id, name: f.name, type: f.type, size: f.size, at: iso(f.at) }));
});
export const portalDownload = createServerFn({ method: "GET" }).inputValidator(z.object({ id })).handler(async ({ data }) => {
  const { cur, clientId } = await portalClient();
  const f = await (await db()).collection<FileDoc>("files").findOne({ _id: data.id, clientId, shared: true });
  if (!f) throw new Error("File not found.");
  await audit({ member: who(cur), action: "file.downloaded", target: `${f.name} (client)`, ip: clientIp() });
  return { name: f.name, type: f.type, base64: Buffer.from(rawBytes(f.data)).toString("base64") };
});
