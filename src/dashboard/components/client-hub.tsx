import { Link, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Select } from "./overlay";
import { Btn, Card, Chip, Field, Notice, inputCls, message, useReauth, when } from "./ui";
import { clientPeople, inviteClient } from "../api/hub.functions";
import { createContract, listContracts } from "../api/contracts.functions";
import { resetMember } from "../api/admin.functions";
import { PACKAGES, PACKAGE_KEYS } from "@/lib/pricing";
import { formatKes } from "../lib/money";
import { BRAND } from "@/lib/brand";

type People = Awaited<ReturnType<typeof clientPeople>>;
const ROLE_HELP = { client_owner: "Can read and sign contracts, see invoices and files", client_billing: "Sees invoices and payments only", client_viewer: "Can follow progress and files, nothing financial" } as const;

/** Team looking after the client, the people who can sign in for the client, and the invite form. */
export function PeopleTab({ clientId, clientName, contacts, startOpen, canEdit }: { clientId: string; clientName: string; contacts: { name: string; email: string; archived: boolean }[]; startOpen: boolean; canEdit: boolean }) {
  const reauth = useReauth();
  const [p, setP] = useState<People | null>(null), [err, setErr] = useState(""), [open, setOpen] = useState(startOpen);
  const [f, setF] = useState({ name: "", email: "", role: "client_owner" as keyof typeof ROLE_HELP }), [done, setDone] = useState<{ name: string; email: string; pw: string } | null>(null), [copied, setCopied] = useState("");
  const load = () => clientPeople({ data: { clientId } }).then(setP).catch((e) => setErr(message(e)));
  useEffect(() => { void load(); }, [clientId]);
  const signIn = typeof window === "undefined" ? "" : `${window.location.origin}/dashboard/login`;
  const text = done ? `Hello ${done.name.split(" ")[0]}, you can now follow your project with ${BRAND}.\nSign in: ${signIn}\nEmail: ${done.email}\nTemporary password: ${done.pw}\nYou will be asked to choose your own password the first time.` : "";
  const copy = async (k: string, v: string) => { try { await navigator.clipboard.writeText(v); setCopied(k); setTimeout(() => setCopied(""), 1800); } catch { /* selectable */ } };
  return (
    <div className="grid gap-3">
      {err && <Notice>{err}</Notice>}
      <Card>
        <h2 className="text-lg font-medium">Our team on {clientName}</h2>
        <p className="mt-1 text-sm text-taupe">The people looking after this client. Change them with Edit above.</p>
        <ul className="mt-2 divide-y divide-ink/5">{!p ? <li className="py-2 text-sm text-taupe">Loading…</li> : p.team.length === 0 ? <li className="py-2 text-sm text-taupe">Nobody is assigned yet.</li> : p.team.map((m) => <li key={m.id} className="flex flex-wrap justify-between gap-2 py-2.5 text-sm"><b className="font-medium">{m.name}</b><span className="text-taupe">{m.role}</span></li>)}</ul>
      </Card>
      <Card>
        <div className="mb-1 flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-medium">Client sign-ins</h2>{(p?.canInvite ?? false) && <Btn onClick={() => { setOpen(!open); setDone(null); }}>{open ? "Close" : "Invite client"}</Btn>}</div>
        <p className="text-sm text-taupe">People from {clientName} who can sign in to see their project, contracts, invoices and files.</p>
        {p && !p.canInvite && canEdit && <p className="mt-2 text-sm text-taupe">Ask an administrator to invite people. Only they can create sign-ins.</p>}
        {open && p?.canInvite && !done && (
          <form className="my-3 grid gap-3 sm:grid-cols-2" onSubmit={async (e) => { e.preventDefault(); setErr(""); try { const r = await reauth(() => inviteClient({ data: { clientId, ...f } })); setDone({ name: f.name, email: f.email, pw: r.tempPassword }); await load(); } catch (x) { setErr(message(x)); } }}>
            {contacts.some((c) => !c.archived && c.email) && <Field label="Fill from a contact"><Select className={inputCls} value="" onChange={(e) => { const c = contacts.find((x) => x.email === e.target.value); if (c) setF({ ...f, name: c.name, email: c.email }); }}><option value="">Choose…</option>{contacts.filter((c) => !c.archived && c.email).map((c) => <option key={c.email} value={c.email}>{c.name}</option>)}</Select></Field>}
            <Field label="Name"><input className={inputCls} required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
            <Field label="Email they will sign in with"><input className={inputCls} type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
            <Field label="What they can do" hint={ROLE_HELP[f.role]}><Select className={inputCls} value={f.role} onChange={(e) => setF({ ...f, role: e.target.value as keyof typeof ROLE_HELP })}><option value="client_owner">Owner</option><option value="client_billing">Billing</option><option value="client_viewer">Viewer</option></Select></Field>
            <div className="sm:col-span-2"><Btn type="submit">Create sign-in</Btn></div>
          </form>
        )}
        {done && (
          <div className="my-3 rounded-2xl bg-surface p-4 text-sm">
            <p className="font-medium">Sign-in created for {done.name}</p>
            <p className="mt-1 text-taupe">The password is shown once. Send it to them now.</p>
            <pre className="mt-2 overflow-x-auto whitespace-pre-wrap break-words rounded-xl bg-paper p-3 text-xs ring-1 ring-ink/10">{text}</pre>
            <div className="mt-2 flex flex-wrap gap-2"><Btn tone="light" onClick={() => void copy("msg", text)}>{copied === "msg" ? "Copied" : "Copy message"}</Btn><a className="inline-flex min-h-11 items-center rounded-full bg-paper px-4 text-ink ring-1 ring-ink/10" target="_blank" rel="noopener noreferrer" href={`https://wa.me/?text=${encodeURIComponent(text)}`}>Send on WhatsApp</a><Btn tone="light" onClick={() => { setDone(null); setF({ name: "", email: "", role: "client_owner" }); }}>Invite another</Btn></div>
          </div>
        )}
        <ul className="mt-2 divide-y divide-ink/5">
          {!p ? <li className="py-2 text-sm text-taupe">Loading…</li> : p.logins.length === 0 ? <li className="py-2 text-sm text-taupe">Nobody from the client can sign in yet.{p.canInvite ? " Use Invite client." : ""}</li> : p.logins.map((m) => (
            <li key={m.id} className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 py-3 text-sm">
              <span className="min-w-0"><b className="font-medium">{m.name}</b> <Chip>{m.roleName}</Chip> {m.status === "suspended" && <Chip tone="bad">Suspended</Chip>}<br /><span className="break-all text-taupe">{m.email}</span><br /><span className="text-taupe">{m.lastSignInAt ? `Last signed in ${when(m.lastSignInAt)}` : "Has not signed in yet"}{m.twoFactor ? " · two-step on" : ""}</span></span>
              {p.canInvite && <Btn tone="light" onClick={async () => { setErr(""); try { const r = await reauth(() => resetMember({ data: { id: m.id, resetTwoFactor: false } })); setDone({ name: m.name, email: m.email, pw: r.tempPassword }); setOpen(false); } catch (x) { setErr(message(x)); } }}>Reset password</Btn>}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

/** Contracts for this client, with create and share in one place. */
export function ContractsTab({ clientId, canEdit }: { clientId: string; canEdit: boolean }) {
  const router = useRouter();
  const [rows, setRows] = useState<Awaited<ReturnType<typeof listContracts>>["contracts"] | null>(null), [err, setErr] = useState(""), [pkg, setPkg] = useState(PACKAGE_KEYS[0]!), [busy, setBusy] = useState(false);
  useEffect(() => { listContracts().then((r) => setRows(r.contracts.filter((c) => c.clientId === clientId))).catch((e) => setErr(message(e))); }, [clientId]);
  return (
    <Card>
      <h2 className="text-lg font-medium">Contracts</h2>
      <p className="mt-1 text-sm text-taupe">Open a contract to edit it, send it for signing, or share a read-only link.</p>
      {err && <div className="mt-2"><Notice>{err}</Notice></div>}
      {canEdit && (
        <div className="mt-3 flex flex-wrap items-end gap-2">
          <Field label="New contract from package"><Select className={inputCls} value={pkg} onChange={(e) => setPkg(e.target.value as typeof pkg)}>{PACKAGE_KEYS.map((k) => <option key={k} value={k}>{PACKAGES[k].name}</option>)}</Select></Field>
          <Btn disabled={busy} onClick={async () => { setBusy(true); setErr(""); try { const r = await createContract({ data: { clientId, package: pkg } }); await router.navigate({ to: "/dashboard/contracts/$id", params: { id: r.id } }); } catch (e) { setErr(message(e)); setBusy(false); } }}>{busy ? "One moment…" : "Create contract"}</Btn>
        </div>
      )}
      <ul className="mt-3 divide-y divide-ink/5">{rows === null ? <li className="py-2 text-sm text-taupe">Loading…</li> : rows.length === 0 ? <li className="py-2 text-sm text-taupe">No contracts yet.</li> : rows.map((c) => <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"><Link to="/dashboard/contracts/$id" params={{ id: c.id }} className="min-w-0 break-words font-medium text-violet">{c.title}</Link><span className="flex items-center gap-2"><Chip>{c.status}</Chip><span className="tabular-nums">{formatKes(c.total)}</span></span></li>)}</ul>
    </Card>
  );
}
