import { createFileRoute, redirect, useRouter } from "@tanstack/react-router";
import { Select } from "@/dashboard/components/overlay";
import { useState } from "react";
import { listClients } from "@/dashboard/api/clients.functions";
import { listRenewals, renewRenewal, saveRenewal, setRenewalArchived } from "@/dashboard/api/renewals.functions";
import { KINDS, KIND_KEYS, type Kind } from "@/dashboard/lib/renewals";
import { BandChip, niceDate } from "@/dashboard/components/renewal-bits";
import { Btn, Card, Chip, Field, Notice, PageTitle, inputCls, message } from "@/dashboard/components/ui";

const SEE = ["domains.view", "hosting.view", "reminders.view"];
export const Route = createFileRoute("/dashboard/renewals")({
  staticData: { sitemap: false },
  beforeLoad: ({ context }) => { if (!SEE.some((c) => context.me?.caps.includes(c as never))) throw redirect({ to: "/dashboard" }); },
  loader: async ({ context }) => ({ ...(await listRenewals({ data: {} })), clients: context.me!.caps.includes("clients.view") ? (await listClients({ data: {} })).clients.map((c) => ({ id: c.id, name: c.name })) : [] }),
  component: Renewals,
});

function Renewals() {
  const d = Route.useLoaderData();
  const router = useRouter();
  const [err, setErr] = useState(""), [adding, setAdding] = useState(false), [kind, setKind] = useState<"" | Kind>(""), [showArchived, setShowArchived] = useState(false);
  const [archived, setArchived] = useState<typeof d.renewals>([]), [renewing, setRenewing] = useState<string | null>(null), [nd, setNd] = useState("");
  const blank = { clientId: d.clients[0]?.id ?? "", kind: "domain" as Kind, name: "", provider: "", expiresOn: "", autoRenew: false, note: "" };
  const [f, setF] = useState(blank);
  const canAdd = d.canEdit.length > 0 && d.clients.length > 0;
  const act = async (fn: () => Promise<unknown>) => { setErr(""); try { await fn(); await router.invalidate(); if (showArchived) setArchived((await listRenewals({ data: { archived: true } })).renewals); return true; } catch (e) { setErr(message(e)); return false; } };
  const rows = d.renewals.filter((r) => !kind || r.kind === kind);
  const counts = { expired: rows.filter((r) => r.band === "expired").length, week: rows.filter((r) => r.days >= 0 && r.days <= 7).length, month: rows.filter((r) => r.days > 7 && r.days <= 30).length };
  const list = (items: typeof rows, isArchived: boolean) => (
    <ul className="divide-y divide-ink/5">
      {items.map((r) => (
        <li key={r.id} className="py-3 text-sm">
          <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
            <div className="min-w-0"><p className="break-all font-medium">{r.name} <Chip>{r.kindLabel}</Chip></p><p className="text-taupe">{r.clientName}{r.provider ? ` · ${r.provider}` : ""} · {niceDate(r.expiresOn)} · auto-renew {r.autoRenew ? "on" : "off"}</p>{r.note && <p className="mt-0.5 text-xs text-taupe">{r.note}</p>}</div>
            <div className="flex flex-wrap items-center gap-2">{!isArchived && <BandChip band={r.band} days={r.days} />}
              {d.canEdit.includes(r.kind) && (isArchived
                ? <Btn tone="light" onClick={() => void act(() => setRenewalArchived({ data: { id: r.id, archived: false } }))}>Restore</Btn>
                : <><Btn tone="light" onClick={() => { setRenewing(renewing === r.id ? null : r.id); setNd(""); }}>Mark renewed</Btn><Btn tone="light" onClick={() => void act(() => setRenewalArchived({ data: { id: r.id, archived: true } }))}>Archive</Btn></>)}
            </div>
          </div>
          {renewing === r.id && (
            <form className="mt-3 flex flex-wrap items-end gap-3 rounded-xl bg-surface p-3" onSubmit={async (e) => { e.preventDefault(); if (await act(() => renewRenewal({ data: { id: r.id, expiresOn: nd } }))) setRenewing(null); }}>
              <Field label="New expiry date" hint="Type the date from the registrar or host."><input type="date" required className={inputCls} value={nd} onChange={(e) => setNd(e.target.value)} /></Field>
              <Btn type="submit">Save new date</Btn>
            </form>
          )}
        </li>
      ))}
    </ul>
  );
  return (
    <>
      <PageTitle title="Renewals">{canAdd && <Btn onClick={() => setAdding(!adding)}>{adding ? "Close" : "Add renewal"}</Btn>}</PageTitle>
      {err && <div className="mb-3"><Notice>{err}</Notice></div>}
      {adding && (
        <Card className="mb-3">
          <form className="grid gap-4 sm:grid-cols-2" onSubmit={async (e) => { e.preventDefault(); if (await act(() => saveRenewal({ data: f }))) { setAdding(false); setF({ ...blank, clientId: f.clientId }); } }}>
            <Field label="Client"><Select className={inputCls} required value={f.clientId} onChange={(e) => setF({ ...f, clientId: e.target.value })}>{d.clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></Field>
            <Field label="Type"><Select className={inputCls} value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value as Kind })}>{KIND_KEYS.filter((k) => d.canEdit.includes(k)).map((k) => <option key={k} value={k}>{KINDS[k]}</option>)}</Select></Field>
            <Field label="Name" hint="For example kamau.co.ke or the hosting plan."><input className={inputCls} required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
            <Field label="Provider"><input className={inputCls} value={f.provider} onChange={(e) => setF({ ...f, provider: e.target.value })} placeholder="Registrar or host" /></Field>
            <Field label="Expires on" hint="Typed by hand from the provider."><input type="date" className={inputCls} required value={f.expiresOn} onChange={(e) => setF({ ...f, expiresOn: e.target.value })} /></Field>
            <Field label="Note"><input className={inputCls} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></Field>
            <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={f.autoRenew} onChange={(e) => setF({ ...f, autoRenew: e.target.checked })} /> Auto-renew is on at the provider</label>
            <div className="sm:col-span-2"><Btn type="submit">Save renewal</Btn></div>
          </form>
        </Card>
      )}
      <div className="mb-3 grid gap-3 sm:grid-cols-3">
        {([["Expired", counts.expired], ["Due in 7 days", counts.week], ["Due in 30 days", counts.month]] as const).map(([k, v]) => <div key={k} className="rounded-2xl border border-ink/10 bg-paper p-5 shadow-sm"><p className="text-sm text-taupe">{k}</p><p className="mt-1 text-3xl font-extrabold">{v}</p></div>)}
      </div>
      <Card>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-medium">Soonest first</h2>
          <Select aria-label="Filter by type" className="min-h-11 rounded-xl bg-surface px-3 text-sm ring-1 ring-ink/10" value={kind} onChange={(e) => setKind(e.target.value as "" | Kind)}><option value="">All types</option>{KIND_KEYS.map((k) => <option key={k} value={k}>{KINDS[k]}</option>)}</Select>
        </div>
        {rows.length === 0 ? <p className="text-sm text-taupe">Nothing is being tracked yet.</p> : list(rows, false)}
      </Card>
      <div className="mt-3"><Btn tone="light" onClick={async () => { const n = !showArchived; setShowArchived(n); if (n) setArchived((await listRenewals({ data: { archived: true } })).renewals); }}>{showArchived ? "Hide archived" : "Show archived"}</Btn></div>
      {showArchived && <Card className="mt-3"><h2 className="mb-2 text-lg font-medium">Archived</h2>{archived.length === 0 ? <p className="text-sm text-taupe">None.</p> : list(archived, true)}</Card>}
    </>
  );
}
