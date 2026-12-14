import { createFileRoute, Link, redirect, useRouter } from "@tanstack/react-router";
import { Select } from "@/dashboard/components/overlay";
import { useState } from "react";
import { listClients } from "@/dashboard/api/clients.functions";
import { listInvoices, saveDraft } from "@/dashboard/api/billing.functions";
import { formatKes, invoiceTotal, parseKes, type Line } from "@/dashboard/lib/money";
import { StateChip } from "@/dashboard/components/billing-bits";
import { niceDate } from "@/dashboard/components/renewal-bits";
import { Btn, Card, Field, Notice, PageTitle, Stat, inputCls, message } from "@/dashboard/components/ui";

export const Route = createFileRoute("/dashboard/billing/")({
  staticData: { sitemap: false },
  beforeLoad: ({ context }) => { const m = context.me; if (!m || !(m.caps.includes("billing.view") || (m.role.startsWith("client_") && m.role !== "client_viewer"))) throw redirect({ to: "/dashboard" }); },
  loader: async ({ context }) => ({ ...(await listInvoices({ data: {} })), clients: context.me!.caps.includes("billing.invoice.create") ? (await listClients({ data: {} })).clients.map((c) => ({ id: c.id, name: c.name })) : [] }),
  component: Billing,
});

type Row = { description: string; qty: string; unit: string };
const blankRow = (): Row => ({ description: "", qty: "1", unit: "" });
const inDays = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);

function Billing() {
  const d = Route.useLoaderData();
  const router = useRouter();
  const [adding, setAdding] = useState(false), [err, setErr] = useState(""), [q, setQ] = useState("");
  const [clientId, setClientId] = useState(d.clients[0]?.id ?? ""), [dueOn, setDueOn] = useState(inDays(14)), [notes, setNotes] = useState(""), [rows, setRows] = useState<Row[]>([blankRow()]);
  const parsed = rows.map((r) => ({ description: r.description.trim(), qty: Number(r.qty), unit: parseKes(r.unit) }));
  const lines: Line[] = parsed.filter((l) => l.description && l.qty > 0 && l.unit !== null).map((l) => ({ description: l.description, qty: l.qty, unit: l.unit as number }));
  const total = invoiceTotal(lines);
  const canSave = lines.length === parsed.filter((l) => l.description || l.unit !== null).length && lines.length > 0 && total > 0 && !!clientId;
  const list = d.invoices.filter((x) => !q || (x.number ?? "draft").toLowerCase().includes(q.toLowerCase()) || x.clientName.toLowerCase().includes(q.toLowerCase()));
  const setRow = (i: number, p: Partial<Row>) => setRows(rows.map((r, j) => (j === i ? { ...r, ...p } : r)));
  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setErr("");
    try { const r = await saveDraft({ data: { clientId, dueOn, items: lines, notes } }); await router.navigate({ to: "/dashboard/billing/$id", params: { id: r.id } }); } catch (x) { setErr(message(x)); }
  };
  return (
    <>
      <PageTitle title="Billing">{d.can.create && d.clients.length > 0 && <Btn onClick={() => setAdding(!adding)}>{adding ? "Close" : "New invoice"}</Btn>}</PageTitle>
      {err && <div className="mb-3"><Notice>{err}</Notice></div>}
      {adding && (
        <Card className="mb-3">
          <form className="grid gap-4" onSubmit={save}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Client"><Select className={inputCls} required value={clientId} onChange={(e) => setClientId(e.target.value)}>{d.clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></Field>
              <Field label="Due on"><input type="date" className={inputCls} required value={dueOn} onChange={(e) => setDueOn(e.target.value)} /></Field>
            </div>
            <fieldset className="grid gap-3"><legend className="mb-1 text-sm font-semibold">Items</legend>
              {rows.map((r, i) => (
                <div key={i} className="grid grid-cols-[1fr_5rem_8rem] gap-2 sm:grid-cols-[1fr_6rem_10rem_auto]">
                  <input aria-label={`Item ${i + 1} description`} className={`${inputCls} col-span-3 sm:col-span-1`} placeholder="What it is for" value={r.description} onChange={(e) => setRow(i, { description: e.target.value })} />
                  <input aria-label={`Item ${i + 1} quantity`} className={inputCls} inputMode="decimal" placeholder="Qty" value={r.qty} onChange={(e) => setRow(i, { qty: e.target.value })} />
                  <input aria-label={`Item ${i + 1} price in KES`} className={inputCls} inputMode="decimal" placeholder="Price in KES" value={r.unit} onChange={(e) => setRow(i, { unit: e.target.value })} />
                  {rows.length > 1 && <Btn tone="light" type="button" onClick={() => setRows(rows.filter((_, j) => j !== i))}>Remove</Btn>}
                </div>
              ))}
              <div><Btn tone="light" type="button" onClick={() => setRows([...rows, blankRow()])}>Add item</Btn></div>
            </fieldset>
            <Field label="Note for the client" hint="Optional. Payment details or terms."><textarea className={inputCls} rows={2} maxLength={1000} value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
            <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-lg font-bold" aria-live="polite">Total {formatKes(total)}</p><Btn type="submit" disabled={!canSave}>Save as draft</Btn></div>
          </form>
        </Card>
      )}
      <div className="mb-3 grid gap-3 sm:grid-cols-3">
        <Stat label="Outstanding" value={formatKes(d.summary.outstanding)} /><Stat label="Overdue" value={formatKes(d.summary.overdue)} /><Stat label="Collected this month" value={formatKes(d.summary.collectedThisMonth)} />
      </div>
      <Card>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-medium">Invoices</h2><input aria-label="Search invoices" type="search" className={`${inputCls} sm:max-w-xs`} placeholder="Number or client" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        {list.length === 0 ? <p className="text-sm text-taupe">{d.invoices.length ? "No invoices match." : "No invoices yet."}</p> : (
          <ul className="divide-y divide-ink/5">
            {list.map((x) => (
              <li key={x.id}><Link to="/dashboard/billing/$id" params={{ id: x.id }} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3 text-sm">
                <span className="min-w-0"><b className="font-medium">{x.number ?? "Draft"}</b> <span className="text-taupe">{x.clientName} · due {niceDate(x.dueOn)}</span></span>
                <span className="flex items-center gap-3"><span className="font-semibold tabular-nums">{formatKes(x.total)}</span>{x.state !== "paid" && x.state !== "draft" && x.state !== "void" && <span className="text-xs text-taupe tabular-nums">owes {formatKes(x.balance)}</span>}<StateChip state={x.state} /></span>
              </Link></li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
