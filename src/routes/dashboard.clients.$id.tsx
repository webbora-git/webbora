import { createFileRoute, Link, redirect, useRouter } from "@tanstack/react-router";
import { Select } from "@/dashboard/components/overlay";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { listRenewals } from "@/dashboard/api/renewals.functions";
import { BandChip, niceDate } from "@/dashboard/components/renewal-bits";
import { shareClient } from "@/dashboard/api/messages.functions";
import { addNote, assignableMembers, downloadFile, getClient, saveClient, saveContact, saveProject, saveSite, setFileShared, uploadFile } from "@/dashboard/api/clients.functions";
import { Btn, Card, Chip, Field, Notice, inputCls, message, when } from "@/dashboard/components/ui";
import { DeletePanel } from "@/dashboard/components/delete-panel";
import { ACCESS_KINDS, archiveAccess, listAccess, saveAccess } from "@/dashboard/api/access.functions";
import { ContractsTab, PeopleTab } from "@/dashboard/components/client-hub";
import { ClientForm, statusTone } from "@/dashboard/components/client-form";

export const Route = createFileRoute("/dashboard/clients/$id")({
  staticData: { sitemap: false },
  beforeLoad: ({ context }) => { if (!context.me?.caps.includes("clients.view")) throw redirect({ to: "/dashboard" }); },
  loader: async ({ params, context }) => ({ ...(await getClient({ data: { id: params.id } })), people: context.me!.caps.includes("clients.edit") ? (await assignableMembers()).members : [] }),
  errorComponent: ({ error }) => <Card><Notice>{message(error)}</Notice><div className="mt-3"><Link to="/dashboard/clients" className="text-sm text-violet">Back to clients</Link></div></Card>,
  component: ClientPage,
});

const TABS = ["Overview", "Contacts", "People and sign-in", "Contracts", "Projects and sites", "Renewals", "Access", "Notes", "Files", "Timeline"] as const;
const size = (n: number) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

function useAct() {
  const router = useRouter(); const [err, setErr] = useState("");
  return { err, setErr, act: async (fn: () => Promise<unknown>) => { setErr(""); try { await fn(); await router.invalidate(); return true; } catch (e) { setErr(message(e)); return false; } } };
}
const Row = ({ children }: { children: ReactNode }) => <li className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 py-3 text-sm">{children}</li>;

function ClientPage() {
  const d = Route.useLoaderData();
  const [tab, setTab] = useState<(typeof TABS)[number]>("Overview");
  const [invite, setInvite] = useState(false);
  const [editing, setEditing] = useState(false), [sharing, setSharing] = useState(false);
  const { err, act } = useAct();
  const router = useRouter(), canDelete = !!Route.useRouteContext().me?.caps.includes("records.delete"), c = d.client, canAccess = !!Route.useRouteContext().me?.caps.includes("credentials.reference.view");
  return (
    <>
      <Link to="/dashboard/clients" className="mb-3 inline-block text-sm text-violet">← All clients</Link>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0"><h1 className="break-words font-display text-[1.9rem] font-medium leading-none tracking-[-0.035em] sm:text-4xl">{c.name}</h1><p className="mt-2 text-sm text-taupe">{c.kind === "company" ? "Company" : "Individual"} · updated {when(c.updatedAt)}</p></div>
        <div className="flex flex-wrap items-center gap-2"><Chip tone={statusTone(c.status)}>{c.status}</Chip>{d.canEdit && <><Btn onClick={() => { setInvite(true); setTab("People and sign-in"); }}>Invite client</Btn><Btn tone="light" onClick={() => setSharing(!sharing)}>Share with team</Btn><Btn tone="light" onClick={() => setEditing(!editing)}>{editing ? "Close" : "Edit"}</Btn></>}</div>
      </div>
      {err && <div className="mb-3"><Notice>{err}</Notice></div>}
      {sharing && d.canEdit && <ShareBox d={d} onDone={() => setSharing(false)} />}
      {editing && <Card className="mb-3"><ClientForm people={d.people} submitLabel="Save changes" initial={{ id: c.id, name: c.name, kind: c.kind, status: c.status, email: c.email, phone: c.phone, address: c.address, website: c.website, regNo: c.regNo, kraPin: c.kraPin, industry: c.industry, assignedTo: c.assignedTo }} onSave={async (v) => { await saveClient({ data: v }); setEditing(false); await act(async () => undefined); }} /></Card>}
      <div role="tablist" aria-label="Client sections" className="no-scrollbar mb-3 flex gap-1 overflow-x-auto">
        {TABS.filter((t) => (d.canSeeSites || t !== "Projects and sites") && (d.canSeeRenewals || t !== "Renewals") && (canAccess || t !== "Access")).map((t) => <button key={t} role="tab" aria-selected={tab === t} type="button" onClick={() => setTab(t)} className={`shrink-0 rounded-full px-4 py-2 text-sm transition ${tab === t ? "bg-ink text-cream" : "bg-paper text-ink/70 ring-1 ring-ink/10"}`}>{t}</button>)}
      </div>
      {tab === "Overview" && (
        <div className="grid gap-3 md:grid-cols-2">
          <Card><h2 className="mb-3 text-lg font-medium">Details</h2><dl className="grid grid-cols-[7rem_1fr] gap-y-2 text-sm">
            {([["Email", c.email], ["Phone", c.phone], ["Website", c.website], ["Address", c.address], ["Industry", c.industry], ["Registration no.", c.regNo], ["KRA PIN", c.kraPin], ["Looked after by", c.assignedNames.join(", ")]] as const).map(([k, v]) => <div key={k} className="contents"><dt className="text-taupe">{k}</dt><dd className="min-w-0 break-words">{v || "Not set"}</dd></div>)}
          </dl></Card>
          <Card><h2 className="mb-3 text-lg font-medium">At a glance</h2><div className="grid grid-cols-3 gap-2 text-center">
            {[["Contacts", d.contacts.filter((x) => !x.archived).length], ["Projects", d.projects.length], ["Sites", d.sites.length]].map(([k, v]) => <div key={k} className="rounded-2xl bg-surface p-3"><p className="font-display text-3xl font-medium tracking-[-0.04em]">{v}</p><p className="text-xs text-taupe">{k}</p></div>)}
          </div></Card>
        </div>
      )}
      {tab === "Contacts" && <Contacts d={d} />}
      {tab === "People and sign-in" && <PeopleTab clientId={c.id} clientName={c.name} contacts={d.contacts} startOpen={invite} canEdit={d.canEdit} />}
      {tab === "Contracts" && <ContractsTab clientId={c.id} canEdit={d.canEdit} />}
      {tab === "Projects and sites" && <ProjectsSites d={d} />}
      {tab === "Renewals" && <ClientRenewals clientId={c.id} />}
      {tab === "Access" && <Access clientId={c.id} />}
      {tab === "Notes" && <Notes d={d} />}
      {tab === "Overview" && canDelete && <DeletePanel kind="client" recordId={c.id} name={c.name} setErr={() => {}} onGone={() => router.navigate({ to: "/dashboard/clients" })} />}
      {tab === "Files" && <Files d={d} />}
      {tab === "Timeline" && (
        <Card><ul className="divide-y divide-ink/5">{d.timeline.length === 0 ? <li className="py-2 text-sm text-taupe">Nothing yet.</li> : d.timeline.map((t) => <Row key={t.id}><span><Chip>{t.kind}</Chip> <span className="ml-1">{t.text}</span> <span className="text-taupe">by {t.byName}</span></span><span className="text-xs text-taupe">{when(t.at)}</span></Row>)}</ul></Card>
      )}
    </>
  );
}
type D = Awaited<ReturnType<typeof getClient>> & { people: { id: string; name: string }[] };

function Contacts({ d }: { d: D }) {
  const { err, act } = useAct();
  const blank = { name: "", role: "", email: "", phone: "", morePhones: "", moreEmails: "", primary: false };
  const lines = (t: string) => t.split(/[\n,;]+/).map((x) => x.trim()).filter(Boolean);
  const [f, setF] = useState(blank), [open, setOpen] = useState(false);
  return (
    <Card>
      <div className="mb-2 flex items-center justify-between"><h2 className="text-lg font-medium">Contacts</h2>{d.canEdit && <Btn tone="light" onClick={() => setOpen(!open)}>{open ? "Close" : "Add contact"}</Btn>}</div>
      {err && <Notice>{err}</Notice>}
      {open && (
        <form className="my-3 grid gap-3 sm:grid-cols-2" onSubmit={async (e) => { e.preventDefault(); if (await act(() => saveContact({ data: { clientId: d.client.id, ...f, morePhones: lines(f.morePhones), moreEmails: lines(f.moreEmails), archived: false } }))) { setF(blank); setOpen(false); } }}>
          <Field label="Name"><input className={inputCls} required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
          <Field label="Role"><input className={inputCls} value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })} /></Field>
          <Field label="Email"><input className={inputCls} type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
          <Field label="Phone"><input className={inputCls} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
          <Field label="Other phone numbers" hint="One per line, or separated by commas."><textarea rows={2} className={inputCls} value={f.morePhones} onChange={(e) => setF({ ...f, morePhones: e.target.value })} /></Field>
          <Field label="Other emails" hint="One per line, or separated by commas."><textarea rows={2} className={inputCls} value={f.moreEmails} onChange={(e) => setF({ ...f, moreEmails: e.target.value })} /></Field>
          <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={f.primary} onChange={(e) => setF({ ...f, primary: e.target.checked })} /> Main contact</label>
          <div className="sm:col-span-2"><Btn type="submit">Save contact</Btn></div>
        </form>
      )}
      <ul className="divide-y divide-ink/5">
        {d.contacts.length === 0 && <li className="py-2 text-sm text-taupe">No contacts yet.</li>}
        {d.contacts.map((x) => (
          <Row key={x.id}>
            <span className={x.archived ? "opacity-60" : ""}><b className="font-medium">{x.name}</b> {x.primary && <Chip tone="good">Main</Chip>} {x.archived && <Chip>Archived</Chip>}<br /><span className="text-taupe">{[x.role, x.email, x.phone, ...x.morePhones, ...x.moreEmails].filter(Boolean).join(" · ") || "No details"}</span></span>
            {d.canEdit && <span className="flex gap-2">{!x.primary && !x.archived && <Btn tone="light" onClick={() => void act(() => saveContact({ data: { id: x.id, clientId: d.client.id, name: x.name, role: x.role, email: x.email, phone: x.phone, morePhones: x.morePhones, moreEmails: x.moreEmails, primary: true, archived: false } }))}>Make main</Btn>}<Btn tone="light" onClick={() => void act(() => saveContact({ data: { id: x.id, clientId: d.client.id, name: x.name, role: x.role, email: x.email, phone: x.phone, morePhones: x.morePhones, moreEmails: x.moreEmails, primary: false, archived: !x.archived } }))}>{x.archived ? "Restore" : "Archive"}</Btn></span>}
          </Row>
        ))}
      </ul>
    </Card>
  );
}

function ProjectsSites({ d }: { d: D }) {
  const { err, act } = useAct();
  const [p, setP] = useState({ name: "", status: "planned" as const, summary: "", startsOn: "", dueOn: "" }), [s, setS] = useState({ name: "", url: "", status: "building" as const, stack: "", projectId: "" });
  const [showP, setShowP] = useState(false), [showS, setShowS] = useState(false);
  const pn = new Map(d.projects.map((x) => [x.id, x.name]));
  return (
    <div className="grid gap-3 lg:grid-cols-2">
      {err && <div className="lg:col-span-2"><Notice>{err}</Notice></div>}
      <Card>
        <div className="mb-2 flex items-center justify-between"><h2 className="text-lg font-medium">Projects</h2>{d.canEditSites && <Btn tone="light" onClick={() => setShowP(!showP)}>{showP ? "Close" : "Add project"}</Btn>}</div>
        {showP && (
          <form className="my-3 grid gap-3" onSubmit={async (e) => { e.preventDefault(); if (await act(() => saveProject({ data: { clientId: d.client.id, ...p } }))) { setShowP(false); setP({ ...p, name: "", summary: "" }); } }}>
            <Field label="Name"><input className={inputCls} required value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} /></Field>
            <Field label="Status"><Select className={inputCls} value={p.status} onChange={(e) => setP({ ...p, status: e.target.value as typeof p.status })}>{["planned", "active", "on_hold", "done"].map((x) => <option key={x} value={x}>{x.replace("_", " ")}</option>)}</Select></Field>
            <div className="grid grid-cols-2 gap-3"><Field label="Starts"><input type="date" className={inputCls} value={p.startsOn} onChange={(e) => setP({ ...p, startsOn: e.target.value })} /></Field><Field label="Due"><input type="date" className={inputCls} value={p.dueOn} onChange={(e) => setP({ ...p, dueOn: e.target.value })} /></Field></div>
            <Field label="Summary"><textarea className={inputCls} rows={3} value={p.summary} onChange={(e) => setP({ ...p, summary: e.target.value })} /></Field>
            <div><Btn type="submit">Save project</Btn></div>
          </form>
        )}
        <ul className="divide-y divide-ink/5">
          {d.projects.length === 0 && <li className="py-2 text-sm text-taupe">No projects yet.</li>}
          {d.projects.map((x) => (
            <Row key={x.id}><span><b className="font-medium">{x.name}</b><br /><span className="text-taupe">{x.summary || "No summary"}{x.dueOn ? ` · due ${x.dueOn}` : ""}</span></span>
              {d.canEditSites ? <Select aria-label={`Status of ${x.name}`} className="rounded-full bg-surface px-3 py-2 text-sm ring-1 ring-ink/10" value={x.status} onChange={(e) => void act(() => saveProject({ data: { id: x.id, clientId: d.client.id, name: x.name, summary: x.summary, startsOn: x.startsOn, dueOn: x.dueOn, status: e.target.value as typeof p.status } }))}>{["planned", "active", "on_hold", "done"].map((v) => <option key={v} value={v}>{v.replace("_", " ")}</option>)}</Select> : <Chip>{x.status.replace("_", " ")}</Chip>}
            </Row>
          ))}
        </ul>
      </Card>
      <Card>
        <div className="mb-2 flex items-center justify-between"><h2 className="text-lg font-medium">Sites</h2>{d.canEditSites && <Btn tone="light" onClick={() => setShowS(!showS)}>{showS ? "Close" : "Add site"}</Btn>}</div>
        {showS && (
          <form className="my-3 grid gap-3" onSubmit={async (e) => { e.preventDefault(); if (await act(() => saveSite({ data: { clientId: d.client.id, ...s, projectId: s.projectId || null } }))) { setShowS(false); setS({ ...s, name: "", url: "", stack: "" }); } }}>
            <Field label="Name"><input className={inputCls} required value={s.name} onChange={(e) => setS({ ...s, name: e.target.value })} /></Field>
            <Field label="Web address"><input className={inputCls} value={s.url} onChange={(e) => setS({ ...s, url: e.target.value })} placeholder="example.co.ke" /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Status"><Select className={inputCls} value={s.status} onChange={(e) => setS({ ...s, status: e.target.value as typeof s.status })}>{["building", "live", "paused", "retired"].map((x) => <option key={x} value={x}>{x}</option>)}</Select></Field>
              <Field label="Project"><Select className={inputCls} value={s.projectId} onChange={(e) => setS({ ...s, projectId: e.target.value })}><option value="">None</option>{d.projects.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</Select></Field>
            </div>
            <Field label="Built with" hint="For example WordPress, Shopify or custom code."><input className={inputCls} value={s.stack} onChange={(e) => setS({ ...s, stack: e.target.value })} /></Field>
            <div><Btn type="submit">Save site</Btn></div>
          </form>
        )}
        <ul className="divide-y divide-ink/5">
          {d.sites.length === 0 && <li className="py-2 text-sm text-taupe">No sites yet.</li>}
          {d.sites.map((x) => (
            <Row key={x.id}><span className="min-w-0"><b className="font-medium">{x.name}</b><br /><span className="break-all text-taupe">{x.url ? <a className="text-violet" href={x.url} target="_blank" rel="noreferrer noopener">{x.url.replace(/^https?:\/\//, "")}</a> : "No address"}{x.stack ? ` · ${x.stack}` : ""}{x.projectId ? ` · ${pn.get(x.projectId) ?? ""}` : ""}</span></span>
              {d.canEditSites ? <Select aria-label={`Status of ${x.name}`} className="rounded-full bg-surface px-3 py-2 text-sm ring-1 ring-ink/10" value={x.status} onChange={(e) => void act(() => saveSite({ data: { id: x.id, clientId: d.client.id, projectId: x.projectId, name: x.name, url: x.url, stack: x.stack, status: e.target.value as typeof s.status } }))}>{["building", "live", "paused", "retired"].map((v) => <option key={v} value={v}>{v}</option>)}</Select> : <Chip tone={x.status === "live" ? "good" : "plain"}>{x.status}</Chip>}
            </Row>
          ))}
        </ul>
      </Card>
    </div>
  );
}

function Notes({ d }: { d: D }) {
  const { err, act } = useAct(); const [t, setT] = useState("");
  return (
    <Card>
      <h2 className="mb-1 text-lg font-medium">Notes</h2><p className="mb-3 text-xs text-taupe">Notes are a permanent record. They can be added but not edited or removed.</p>
      {err && <Notice>{err}</Notice>}
      <form className="mb-3 grid gap-3" onSubmit={async (e) => { e.preventDefault(); if (await act(() => addNote({ data: { clientId: d.client.id, projectId: null, text: t } }))) setT(""); }}>
        <textarea aria-label="New note" className={inputCls} rows={3} required maxLength={4000} value={t} onChange={(e) => setT(e.target.value)} placeholder="What happened, what was agreed…" />
        <div><Btn type="submit" disabled={!t.trim()}>Add note</Btn></div>
      </form>
      <ul className="divide-y divide-ink/5">{d.notes.length === 0 && <li className="py-2 text-sm text-taupe">No notes yet.</li>}{d.notes.map((n) => <li key={n.id} className="py-3 text-sm"><p className="whitespace-pre-wrap break-words">{n.text}</p><p className="mt-1 text-xs text-taupe">{n.authorName} · {when(n.at)}</p></li>)}</ul>
    </Card>
  );
}

function Files({ d }: { d: D }) {
  const { err, act, setErr } = useAct(); const ref = useRef<HTMLInputElement>(null);
  const canUp = d.canEdit || d.canEditSites, [share, setShare] = useState(false);
  const pick = async (file: File) => {
    if (file.size > 3 * 1024 * 1024) { setErr("Files can be up to 3 MB."); return; }
    const base64 = await new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1] ?? ""); r.onerror = () => no(r.error); r.readAsDataURL(file); });
    await act(() => uploadFile({ data: { clientId: d.client.id, projectId: null, name: file.name, type: file.type || "application/octet-stream", base64, shared: share } }));
  };
  const get = async (id: string) => {
    await act(async () => {
      const f = await downloadFile({ data: { id } });
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([Uint8Array.from(atob(f.base64), (c) => c.charCodeAt(0))], { type: f.type })); a.download = f.name; a.click(); URL.revokeObjectURL(a.href);
    });
  };
  return (
    <Card>
      <div className="mb-2 flex items-center justify-between"><h2 className="text-lg font-medium">Files</h2>{canUp && <><input ref={ref} type="file" className="sr-only" aria-label="Choose a file" onChange={(e) => { const f = e.target.files?.[0]; if (f) void pick(f); e.target.value = ""; }} /><Btn tone="light" onClick={() => ref.current?.click()}>Attach file</Btn></>}</div>
      {canUp && <label className="mb-2 flex items-center gap-2 text-sm"><input type="checkbox" checked={share} onChange={(e) => setShare(e.target.checked)} /> Show the next file I attach to the client</label>}
      {err && <Notice>{err}</Notice>}
      <ul className="divide-y divide-ink/5">
        {d.files.length === 0 && <li className="py-2 text-sm text-taupe">No files yet. Up to 3 MB each.</li>}
        {d.files.map((f) => <Row key={f.id}><span className="min-w-0 break-all"><b className="font-medium">{f.name}</b> {f.shared && <Chip tone="good">Client can see</Chip>}<br /><span className="text-taupe">{size(f.size)} · {f.byName} · {when(f.at)}</span></span><span className="flex flex-wrap gap-2">{canUp && <Btn tone="light" onClick={() => void act(() => setFileShared({ data: { id: f.id, shared: !f.shared } }))}>{f.shared ? "Hide from client" : "Show to client"}</Btn>}<Btn tone="light" onClick={() => void get(f.id)}>Download</Btn></span></Row>)}
      </ul>
    </Card>
  );
}

function ClientRenewals({ clientId }: { clientId: string }) {
  const [rows, setRows] = useState<Awaited<ReturnType<typeof listRenewals>>["renewals"] | null>(null), [err, setErr] = useState("");
  useEffect(() => { listRenewals({ data: { clientId } }).then((r) => setRows(r.renewals)).catch((e) => setErr(message(e))); }, [clientId]);
  return (
    <Card>
      <div className="mb-2 flex items-center justify-between"><h2 className="text-lg font-medium">Renewals</h2><Link to="/dashboard/renewals" className="text-sm text-violet">Manage renewals</Link></div>
      {err && <Notice>{err}</Notice>}
      {rows && rows.length === 0 && <p className="py-2 text-sm text-taupe">No domains or hosting tracked for this client yet.</p>}
      <ul className="divide-y divide-ink/5">{rows?.map((r) => <Row key={r.id}><span className="min-w-0 break-all"><b className="font-medium">{r.name}</b> <span className="text-taupe">{r.kindLabel}{r.provider ? ` · ${r.provider}` : ""} · {niceDate(r.expiresOn)}</span></span><BandChip band={r.band} days={r.days} /></Row>)}</ul>
    </Card>
  );
}

type AccessItem = Awaited<ReturnType<typeof listAccess>>["items"][number];
const blank = { id: "", kind: "hosting" as keyof typeof ACCESS_KINDS, label: "", url: "", account: "", whereKept: "", holder: "", note: "" };

/** A list of where each login lives and who holds it. Passwords and keys are never stored here. */
function Access({ clientId }: { clientId: string }) {
  const [data, setData] = useState<Awaited<ReturnType<typeof listAccess>> | null>(null), [err, setErr] = useState(""), [f, setF] = useState<typeof blank | null>(null), [showOld, setShowOld] = useState(false);
  const load = () => listAccess({ data: { clientId } }).then(setData).catch((e) => setErr(message(e)));
  useEffect(() => { void load(); }, [clientId]);
  const run = async (fn: () => Promise<unknown>) => { setErr(""); try { await fn(); await load(); return true; } catch (e) { setErr(message(e)); return false; } };
  const edit = (i: AccessItem) => setF({ id: i.id, kind: i.kind, label: i.label, url: i.url, account: i.account, whereKept: i.whereKept, holder: i.holder, note: i.note });
  const items = (data?.items ?? []).filter((i) => showOld || !i.archived);
  return (
    <Card>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-medium">Access</h2>{data?.canEdit && <Btn onClick={() => setF(f ? null : { ...blank })}>{f ? "Close" : "Add access"}</Btn>}</div>
      <p className="mb-3 text-sm text-taupe">Where each login is kept and who holds it. Never type a password or key here.</p>
      {err && <div className="mb-3"><Notice>{err}</Notice></div>}
      {f && (
        <form className="mb-4 grid gap-3 rounded-xl bg-surface p-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); void run(() => saveAccess({ data: { clientId, ...f, ...(f.id ? {} : { id: undefined }) } as never })).then((ok) => ok && setF(null)); }}>
          <Field label="What it is for"><input className={inputCls} required value={f.label} onChange={(e) => setF({ ...f, label: e.target.value })} placeholder="Hosting control panel" /></Field>
          <Field label="Type"><Select className={inputCls} value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value as typeof f.kind })}>{Object.entries(ACCESS_KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select></Field>
          <Field label="Sign-in address"><input className={inputCls} value={f.url} onChange={(e) => setF({ ...f, url: e.target.value })} /></Field>
          <Field label="Account name or email"><input className={inputCls} value={f.account} onChange={(e) => setF({ ...f, account: e.target.value })} /></Field>
          <Field label="Where the password is kept" hint="For example: team password manager, vault Clients."><input className={inputCls} required value={f.whereKept} onChange={(e) => setF({ ...f, whereKept: e.target.value })} /></Field>
          <Field label="Who holds it"><input className={inputCls} value={f.holder} onChange={(e) => setF({ ...f, holder: e.target.value })} /></Field>
          <div className="sm:col-span-2"><Field label="Note"><input className={inputCls} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></Field></div>
          <div className="sm:col-span-2"><Btn type="submit">Save</Btn></div>
        </form>
      )}
      {data && items.length === 0 && <p className="py-2 text-sm text-taupe">Nothing recorded yet.</p>}
      <ul className="divide-y divide-ink/5">
        {items.map((i) => (
          <Row key={i.id}>
            <span className="min-w-0 break-words"><b className="font-medium">{i.label}</b> <span className="text-taupe">{i.kindLabel}{i.archived ? " · archived" : ""}</span><br /><span className="text-taupe">{i.account && `${i.account} · `}Password kept in: {i.whereKept}{i.holder && ` · held by ${i.holder}`}</span>{i.url && <><br /><a href={/^https?:\/\//i.test(i.url) ? i.url : `https://${i.url}`} target="_blank" rel="noreferrer" className="break-all text-violet">{i.url}</a></>}{i.note && <><br /><span className="text-taupe">{i.note}</span></>}</span>
            {data?.canEdit && <span className="flex gap-2"><Btn tone="light" onClick={() => edit(i)}>Edit</Btn><Btn tone="light" onClick={() => void run(() => archiveAccess({ data: { id: i.id, archived: !i.archived } }))}>{i.archived ? "Restore" : "Archive"}</Btn></span>}
          </Row>
        ))}
      </ul>
      {data?.items.some((i) => i.archived) && <div className="mt-3"><Btn tone="light" onClick={() => setShowOld(!showOld)}>{showOld ? "Hide archived" : "Show archived"}</Btn></div>}
    </Card>
  );
}

function ShareBox({ d, onDone }: { d: D; onDone: () => void }) {
  const [ids, setIds] = useState<string[]>([]), [board, setBoard] = useState(false), [note, setNote] = useState(""), [busy, setBusy] = useState(false), [msg, setMsg] = useState("");
  const go = async () => {
    setBusy(true); setMsg("");
    try { const r = await shareClient({ data: { clientId: d.client.id, memberIds: ids, toBoard: board, note, projectName: d.projects[0]?.name ?? "" } }); setMsg(`Shared with ${r.shared} person(s) and messaged them.`); setTimeout(onDone, 1500); } catch (e) { setMsg(message(e)); } finally { setBusy(false); }
  };
  return (
    <Card className="mb-3 space-y-3">
      <h2 className="text-lg font-bold">Share with your team</h2>
      <p className="text-sm text-taupe">People you pick are given access to this client and sent a message with a link. Developers only see the clients you share with them.</p>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Team members">
        {d.people.map((p) => { const on = ids.includes(p.id); return <button type="button" key={p.id} aria-pressed={on} onClick={() => setIds(on ? ids.filter((x) => x !== p.id) : [...ids, p.id])} className={`min-h-10 rounded-full px-4 text-sm font-semibold ${on ? "bg-ink text-cream" : "bg-surface ring-1 ring-ink/10"}`}>{p.name}</button>; })}
      </div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={board} onChange={(e) => setBoard(e.target.checked)} /> Also post on the notice board</label>
      <textarea aria-label="A note for them" rows={2} maxLength={600} className={inputCls} placeholder="A note for them (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
      {msg && <Notice tone={msg.startsWith("Shared") ? "good" : "bad"}>{msg}</Notice>}
      <Btn disabled={busy || (!ids.length && !board)} onClick={() => void go()}>Share</Btn>
    </Card>
  );
}
