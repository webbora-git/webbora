import { createFileRoute, redirect, useRouter } from "@tanstack/react-router";
import { Select } from "@/dashboard/components/overlay";
import { useEffect, useState } from "react";
import { clientSites, createWork, listWork, updateWork, SEVERITY, WORK_KINDS, WORK_STATUS } from "@/dashboard/api/maintenance.functions";
import { niceDate } from "@/dashboard/components/renewal-bits";
import { Btn, Card, Chip, Field, Notice, PageTitle, inputCls, message, when } from "@/dashboard/components/ui";

export const Route = createFileRoute("/dashboard/maintenance")({
  staticData: { sitemap: false },
  beforeLoad: ({ context }) => { const m = context.me; if (!m || !(m.caps.includes("maintenance.view") || m.role === "client_owner" || m.role === "client_billing")) throw redirect({ to: "/dashboard" }); },
  loader: () => listWork({ data: {} }),
  component: Maintenance,
});

type Item = Awaited<ReturnType<typeof listWork>>["items"][number];
const tone = (i: Item) => (i.status === "done" ? "good" : i.kind === "incident" && i.severity === "high" ? "bad" : i.status === "planned" ? "plain" : "warn") as "good" | "bad" | "warn" | "plain";

function Maintenance() {
  const d = Route.useLoaderData(), router = useRouter();
  const [err, setErr] = useState(""), [adding, setAdding] = useState(false), [openOnly, setOpenOnly] = useState(true), [sel, setSel] = useState<string | null>(null);
  const [sites, setSites] = useState<{ id: string; name: string }[]>([]);
  const [f, setF] = useState({ clientId: d.clients[0]?.id ?? "", siteId: "", kind: "maintenance" as "maintenance" | "incident", title: "", severity: "low" as keyof typeof SEVERITY, on: d.today, details: "", shareWithClient: false });
  useEffect(() => { if (adding && f.clientId) clientSites({ data: { clientId: f.clientId } }).then(setSites).catch(() => setSites([])); }, [adding, f.clientId]);
  const run = async (fn: () => Promise<unknown>) => { setErr(""); try { await fn(); await router.invalidate(); return true; } catch (e) { setErr(message(e)); return false; } };
  const list = d.items.filter((i) => !openOnly || i.status !== "done");
  return (
    <>
      <PageTitle title="Maintenance">{d.can.edit && d.clients.length > 0 && <Btn onClick={() => setAdding(!adding)}>{adding ? "Close" : "Log work"}</Btn>}</PageTitle>
      {err && <div className="mb-3"><Notice>{err}</Notice></div>}
      {adding && (
        <Card className="mb-3">
          <form className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); void run(() => createWork({ data: { ...f, siteId: f.siteId || null } })).then((ok) => ok && (setAdding(false), setF({ ...f, title: "", details: "", shareWithClient: false }))); }}>
            <Field label="Client"><Select className={inputCls} value={f.clientId} onChange={(e) => setF({ ...f, clientId: e.target.value, siteId: "" })}>{d.clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></Field>
            <Field label="Site" hint="Optional."><Select className={inputCls} value={f.siteId} onChange={(e) => setF({ ...f, siteId: e.target.value })}><option value="">Whole client</option>{sites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select></Field>
            <Field label="Kind"><Select className={inputCls} value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value as typeof f.kind })}>{Object.entries(WORK_KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select></Field>
            <Field label="Severity"><Select className={inputCls} value={f.severity} onChange={(e) => setF({ ...f, severity: e.target.value as typeof f.severity })}>{Object.entries(SEVERITY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select></Field>
            <div className="sm:col-span-2"><Field label="What it is"><input className={inputCls} required minLength={3} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field></div>
            <Field label="Date"><input type="date" className={inputCls} required value={f.on} onChange={(e) => setF({ ...f, on: e.target.value })} /></Field>
            <label className="flex items-center gap-2 self-end pb-3 text-sm"><input type="checkbox" checked={f.shareWithClient} onChange={(e) => setF({ ...f, shareWithClient: e.target.checked })} /> Show to the client</label>
            <div className="sm:col-span-2"><Field label="Details"><textarea className={inputCls} rows={3} maxLength={1500} value={f.details} onChange={(e) => setF({ ...f, details: e.target.value })} /></Field></div>
            <div className="sm:col-span-2"><Btn type="submit">Save</Btn></div>
          </form>
        </Card>
      )}
      <Card>
        <div className="mb-3 flex items-center justify-between gap-3"><h2 className="text-lg font-medium">Work and incidents</h2><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={openOnly} onChange={(e) => setOpenOnly(e.target.checked)} /> Open only</label></div>
        {list.length === 0 ? <p className="text-sm text-taupe">{d.items.length ? "Nothing open." : "Nothing logged yet."}</p> : (
          <ul className="divide-y divide-ink/5">{list.map((i) => <Row key={i.id} i={i} open={sel === i.id} toggle={() => setSel(sel === i.id ? null : i.id)} canEdit={d.can.edit} run={run} />)}</ul>
        )}
      </Card>
    </>
  );
}

function Row({ i, open, toggle, canEdit, run }: { i: Item; open: boolean; toggle: () => void; canEdit: boolean; run: (fn: () => Promise<unknown>) => Promise<boolean> }) {
  const [status, setStatus] = useState(i.status), [text, setText] = useState(""), [share, setShare] = useState(i.shareWithClient);
  return (
    <li className="py-3 text-sm">
      <button type="button" onClick={toggle} aria-expanded={open} className="flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-1 text-left">
        <span className="min-w-0"><b className="font-medium">{i.title}</b> <span className="text-taupe">{i.clientName}{i.siteName ? ` · ${i.siteName}` : ""} · {i.kindLabel} · {niceDate(i.on)}</span></span>
        <span className="flex items-center gap-2">{i.kind === "incident" && <Chip tone={i.severity === "high" ? "bad" : "plain"}>{i.severityLabel}</Chip>}<Chip tone={tone(i)}>{i.statusLabel}</Chip></span>
      </button>
      {open && (
        <div className="mt-3 grid gap-3 rounded-xl bg-surface p-4">
          {i.details && <p className="whitespace-pre-wrap">{i.details}</p>}
          {i.resolvedOn && <p className="text-taupe">Finished {niceDate(i.resolvedOn)}.</p>}
          {i.updates.length > 0 && <ul className="grid gap-1">{i.updates.map((u, k) => <li key={k}><b className="font-medium">{u.byName}</b> <span className="text-taupe">{when(u.at)}</span><br />{u.text}</li>)}</ul>}
          {canEdit && (
            <form className="grid gap-3 border-t border-ink/10 pt-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); void run(() => updateWork({ data: { id: i.id, status, text, shareWithClient: share } })).then((ok) => ok && setText("")); }}>
              <Field label="Status"><Select className={inputCls} value={status} onChange={(e) => setStatus(e.target.value as typeof status)}>{Object.entries(WORK_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select></Field>
              <label className="flex items-center gap-2 self-end pb-3"><input type="checkbox" checked={share} onChange={(e) => setShare(e.target.checked)} /> Show to the client</label>
              <div className="sm:col-span-2"><Field label="Add a note" hint="Optional."><input className={inputCls} maxLength={500} value={text} onChange={(e) => setText(e.target.value)} /></Field></div>
              <div className="sm:col-span-2"><Btn type="submit">Save update</Btn></div>
            </form>
          )}
        </div>
      )}
    </li>
  );
}
