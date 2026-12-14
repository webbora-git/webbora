import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { db } from "../server/db";
import { audit } from "../server/audit";
import { hashPassword, tempPassword } from "../server/security";
import { allRoles, clientIp, newId, requireMember, who, type MemberDoc } from "../server/session";
import { escapeRe, logActivity, normaliseUrl, type ClientDoc, type ContactDoc, type NoteDoc, type ProjectDoc } from "../server/records";
import type { ContractDoc } from "../server/contracts";
import { buildTemplate } from "../lib/contracts";
import { MAX_CENTS } from "../lib/money";
import { PACKAGE_KEYS, type PackageKey } from "@/lib/pricing";
import { shareClient } from "./messages.functions";

const s = (max: number) => z.string().trim().max(max);
const email = z.union([z.literal(""), z.string().trim().toLowerCase().email().max(200)]);
const day = z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]);
const RECENT_MIN = 30;

const input = z.object({
  client: z.object({ name: s(120).min(2), kind: z.enum(["company", "individual"]), status: z.enum(["lead", "active"]), email, phone: s(40), address: s(300), website: s(200), regNo: s(60).default(""), kraPin: s(20).default(""), industry: s(80).default("") }),
  contacts: z.array(z.object({ name: s(100).min(2), role: s(80), email, phone: s(40), morePhones: z.array(s(40)).max(6).default([]), moreEmails: z.array(email).max(6).default([]) })).max(12),
  assignedTo: z.array(z.string().max(60)).max(30).default([]),
  project: z.object({ name: s(120).min(2), summary: s(1000), startsOn: day, dueOn: day }).nullable().default(null),
  meetingNote: s(4000).default(""),
  contract: z.object({ package: z.enum(PACKAGE_KEYS as [PackageKey, ...PackageKey[]]), total: z.number().int().min(100).max(MAX_CENTS), dueDates: z.array(day).max(4).default([]), scope: z.array(s(160).min(1)).max(30).default([]) }).nullable().default(null),
  logins: z.array(z.object({ contactIndex: z.number().int().min(0).max(11), role: z.enum(["client_owner", "client_billing", "client_viewer"]), email: z.string().trim().toLowerCase().email().max(200) })).max(12).default([]),
  share: z.object({ memberIds: z.array(z.string().max(60)).max(30), toBoard: z.boolean(), note: s(600) }).nullable().default(null),
});

/** One-form onboarding: client, people, project, a draft contract, client sign-ins and telling the team. Steps the person has no permission for are skipped and reported. */
export const onboardClient = createServerFn({ method: "POST" }).inputValidator(input).handler(async ({ data }) => {
  const cur = await requireMember("clients.edit");
  const d = await db(), skipped: string[] = [];
  const canProject = cur.caps.has("sites.edit"), canContract = cur.caps.has("contracts.edit"), canLogins = cur.caps.has("team.manage");
  const wantLogins = data.logins.length > 0 && canLogins;
  if (wantLogins && Date.now() - cur.session.recentAuthAt.getTime() > RECENT_MIN * 60e3) throw new Error("REAUTH");

  const col = d.collection<ClientDoc>("clients");
  if (await col.findOne({ name: { $regex: `^${escapeRe(data.client.name)}$`, $options: "i" } })) throw new Error("A client with that name already exists.");
  const members = d.collection<MemberDoc>("members");
  const roles = await allRoles();
  for (const l of wantLogins ? data.logins : []) {
    if (await members.findOne({ email: l.email })) throw new Error(`A sign-in with ${l.email} already exists.`);
    if (!roles.some((r) => r.key === l.role)) throw new Error("That client role does not exist.");
    if (!data.contacts[l.contactIndex]) throw new Error("A sign-in points to a person who is not in the list.");
  }
  if (new Set(data.logins.map((l) => l.email)).size !== data.logins.length) throw new Error("Each sign-in needs its own email.");

  const now = new Date(), clientId = newId();
  const validStaff = new Set((await members.find({ _id: { $in: data.assignedTo }, status: "active" }, { projection: { _id: 1 } }).toArray()).map((m) => m._id));
  const assignedTo = data.assignedTo.filter((a) => validStaff.has(a));
  if (cur.role?.scope !== "everything" && !assignedTo.includes(cur.me.id)) assignedTo.push(cur.me.id);
  await col.insertOne({ _id: clientId, ...data.client, kraPin: data.client.kraPin.toUpperCase(), website: data.client.website ? normaliseUrl(data.client.website) : "", assignedTo, createdBy: cur.me.id, createdAt: now, updatedAt: now });
  await audit({ member: who(cur), action: "client.created", target: data.client.name, detail: "through onboarding", ip: clientIp() });
  await logActivity(cur, clientId, "client", "Client created through onboarding");

  const contactIds: string[] = [];
  for (const [i, c] of data.contacts.entries()) {
    const _id = newId(); contactIds.push(_id);
    await d.collection<ContactDoc>("contacts").insertOne({ _id, clientId, name: c.name, role: c.role, email: c.email, phone: c.phone, morePhones: c.morePhones.filter(Boolean), moreEmails: c.moreEmails.filter(Boolean), primary: i === 0, archived: false, createdAt: now });
  }
  if (data.contacts.length) await logActivity(cur, clientId, "contact", `${data.contacts.length} contact${data.contacts.length === 1 ? "" : "s"} added`);

  let projectName = "";
  if (data.project) {
    if (!canProject) skipped.push("project (you cannot create projects)");
    else {
      await d.collection<ProjectDoc>("projects").insertOne({ _id: newId(), clientId, name: data.project.name, status: "planned", summary: data.project.summary, startsOn: data.project.startsOn, dueOn: data.project.dueOn, createdAt: now, updatedAt: now });
      projectName = data.project.name;
      await logActivity(cur, clientId, "project", `Project ${data.project.name} created`);
    }
  }
  if (data.meetingNote) await d.collection<NoteDoc>("notes").insertOne({ _id: newId(), clientId, projectId: null, text: data.meetingNote, authorId: cur.me.id, authorName: cur.me.name, at: now });

  let contractId: string | null = null;
  if (data.contract) {
    if (!canContract) skipped.push("contract (you cannot draft contracts)");
    else {
      const draft = buildTemplate(data.contract.package, data.client.name, data.contract.total, data.contract.dueDates);
      if (data.contract.scope.length) draft.scope = data.contract.scope;
      if (projectName) draft.title = `${projectName} agreement`;
      if (data.client.address) draft.party.address = data.client.address;
      contractId = crypto.randomUUID();
      await d.collection<ContractDoc>("contracts").insertOne({ ...draft, _id: contractId, clientId, status: "draft", sentAt: null, sentById: null, company: null, signature: null, createdBy: cur.me.id, createdAt: now, updatedAt: now });
      await audit({ member: who(cur), action: "contract.created", target: `${draft.title} for ${data.client.name}`, detail: "through onboarding", ip: clientIp() });
      await logActivity(cur, clientId, "contract", `Contract drafted: ${draft.title}`);
    }
  }

  const logins: { name: string; email: string; role: string; tempPassword: string }[] = [];
  if (data.logins.length) {
    if (!canLogins) skipped.push("client sign-ins (you cannot add members)");
    else for (const l of data.logins) {
      const pw = tempPassword(), name = data.contacts[l.contactIndex]!.name;
      await members.insertOne({ _id: newId(), email: l.email, name, role: l.role, extraCaps: [], passwordHash: hashPassword(pw), mustChangePassword: true, totp: null, status: "active", clientId, createdAt: now, lastSignInAt: null, failedAttempts: 0, lockedUntil: null } as MemberDoc);
      await audit({ member: who(cur), action: "member.created", target: `${l.email} as ${l.role}`, detail: "through onboarding", ip: clientIp() });
      logins.push({ name, email: l.email, role: l.role, tempPassword: pw });
    }
  }

  let shared = 0;
  if (data.share && (data.share.memberIds.length || data.share.toBoard)) { shared = (await shareClient({ data: { clientId, memberIds: data.share.memberIds, toBoard: data.share.toBoard, note: data.share.note, projectName } })).shared; }
  return { clientId, contractId, logins, shared, skipped };
});
