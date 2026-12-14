import { createFileRoute, Link, redirect, useRouter } from "@tanstack/react-router";
import { Select } from "@/dashboard/components/overlay";
import { useState } from "react";
import { getInvoice, issueInvoice, recordPayment, refundPayment, voidInvoice } from "@/dashboard/api/billing.functions";
import { METHODS, formatKes, parseKes, toInput, type Method } from "@/dashboard/lib/money";
import { StateChip } from "@/dashboard/components/billing-bits";
import { niceDate } from "@/dashboard/components/renewal-bits";
import { DeletePanel } from "@/dashboard/components/delete-panel";
import { Btn, Card, Field, Notice, inputCls, message, useReauth } from "@/dashboard/components/ui";

export const Route = createFileRoute("/dashboard/billing/$id")({
  staticData: { sitemap: false },
  beforeLoad: ({ context }) => { const m = context.me; if (!m || !(m.caps.includes("billing.view") || (m.role.startsWith("client_") && m.role !== "client_viewer"))) throw redirect({ to: "/dashboard" }); },
  loader: ({ params }) => getInvoice({ data: { id: params.id } }),
  errorComponent: ({ error }) => <Card><Notice>{message(error)}</Notice><div className="mt-3"><Link to="/dashboard/billing" className="text-sm text-violet">Back to billing</Link></div></Card>,
  component: InvoicePage,
});

const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Nairobi" });

function InvoicePage() {
  const { invoice: inv, payments, can } = Route.useLoaderData();
  const router = useRouter(), reauth = useReauth(), canDelete = !!Route.useRouteContext().me?.caps.includes("records.delete");
  const [err, setErr] = useState(""), [panel, setPanel] = useState<"" | "pay" | "refund" | "void">("");
  const [f, setF] = useState({ amount: "", paidOn: today(), method: "mpesa" as Method, reference: "", note: "" }), [reason, setReason] = useState("");
  const act = async (fn: () => Promise<unknown>) => { setErr(""); try { await reauth(fn); setPanel(""); await router.invalidate(); } catch (e) { setErr(message(e)); } };
  const cents = parseKes(f.amount);
  const submitMove = (kind: "pay" | "refund") => async (e: React.FormEvent) => {
    e.preventDefault();
    if (cents === null || cents <= 0) { setErr("Type the amount in KES, for example 12,500 or 12500.50."); return; }
    const body = { invoiceId: inv.id, amount: cents, paidOn: f.paidOn, method: f.method, reference: f.reference, note: f.note };
    await act(() => (kind === "pay" ? recordPayment({ data: body }) : refundPayment({ data: body })));
    setF({ ...f, amount: "", reference: "", note: "" });
  };
  const moveForm = (kind: "pay" | "refund") => (
    <form className="mt-3 grid gap-3 rounded-xl bg-surface p-4 sm:grid-cols-2" onSubmit={submitMove(kind)}>
      <Field label="Amount in KES" hint={kind === "pay" ? `Balance is ${formatKes(inv.balance)}.` : `Up to ${formatKes(inv.paid)} can be refunded.`}><input className={inputCls} inputMode="decimal" required value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} /></Field>
      <Field label="Date"><input type="date" className={inputCls} required max={today()} value={f.paidOn} onChange={(e) => setF({ ...f, paidOn: e.target.value })} /></Field>
      <Field label="Method"><Select className={inputCls} value={f.method} onChange={(e) => setF({ ...f, method: e.target.value as Method })}>{Object.entries(METHODS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select></Field>
      <Field label="Reference" hint="M-Pesa code, bank slip or cheque number."><input className={inputCls} value={f.reference} onChange={(e) => setF({ ...f, reference: e.target.value })} /></Field>
      <div className="sm:col-span-2"><Field label={kind === "refund" ? "Why is this being refunded?" : "Note"}><input className={inputCls} required={kind === "refund"} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></Field></div>
      <div className="sm:col-span-2"><Btn type="submit">{kind === "pay" ? "Record payment" : "Record refund"}</Btn></div>
    </form>
  );
  return (
    <>
      <Link to="/dashboard/billing" className="mb-3 inline-block text-sm text-violet">← All invoices</Link>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0"><h1 className="text-2xl font-extrabold md:text-3xl">{inv.number ?? "Draft invoice"}</h1><p className="mt-1 text-sm text-taupe">{inv.clientName} · {inv.issuedOn ? `issued ${niceDate(inv.issuedOn)} · ` : ""}due {niceDate(inv.dueOn)}</p></div>
        <StateChip state={inv.state} />
      </div>
      {err && <div className="mb-3"><Notice>{err}</Notice></div>}
      <Card className="mb-3">
        <ul className="divide-y divide-ink/5">
          {inv.items.map((l, i) => <li key={i} className="flex flex-wrap items-baseline justify-between gap-x-4 py-2.5 text-sm"><span className="min-w-0 break-words">{l.description} <span className="text-taupe">{l.qty} × {formatKes(l.unit)}</span></span><span className="font-semibold tabular-nums">{formatKes(l.amount)}</span></li>)}
        </ul>
        <dl className="mt-3 grid gap-1 border-t border-ink/10 pt-3 text-sm tabular-nums">
          <div className="flex justify-between"><dt className="text-taupe">Total</dt><dd className="font-bold">{formatKes(inv.total)}</dd></div>
          {inv.status === "issued" && <><div className="flex justify-between"><dt className="text-taupe">Paid</dt><dd>{formatKes(inv.paid)}</dd></div><div className="flex justify-between"><dt className="text-taupe">Balance</dt><dd className="font-bold">{formatKes(inv.balance)}</dd></div></>}
        </dl>
        {inv.notes && <p className="mt-3 whitespace-pre-wrap text-sm text-taupe">{inv.notes}</p>}
        {inv.status === "void" && <p className="mt-3 text-sm text-taupe">Voided: {inv.voidReason}</p>}
      </Card>
      <div className="mb-3 flex flex-wrap gap-2">
        {inv.status === "draft" && can.issue && <Btn onClick={() => void act(() => issueInvoice({ data: { id: inv.id } }))}>Issue invoice</Btn>}
        {inv.status === "issued" && can.pay && inv.balance > 0 && <Btn onClick={() => setPanel(panel === "pay" ? "" : "pay")}>Record payment</Btn>}
        {inv.status === "issued" && can.refund && inv.paid > 0 && <Btn tone="light" onClick={() => setPanel(panel === "refund" ? "" : "refund")}>Refund</Btn>}
        {inv.status === "issued" && can.issue && inv.paid === 0 && <Btn tone="light" onClick={() => setPanel(panel === "void" ? "" : "void")}>Void</Btn>}
      </div>
      {panel === "pay" && moveForm("pay")}
      {panel === "refund" && moveForm("refund")}
      {panel === "void" && (
        <form className="mb-3 grid gap-3 rounded-xl bg-surface p-4" onSubmit={(e) => { e.preventDefault(); void act(() => voidInvoice({ data: { id: inv.id, reason } })); }}>
          <Field label="Why is this invoice being voided?" hint="The invoice and its number stay on record."><input className={inputCls} required minLength={3} value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
          <div><Btn type="submit">Void invoice</Btn></div>
        </form>
      )}
      {inv.status === "draft" && !can.issue && <p className="mb-3 text-sm text-taupe">This draft is waiting for someone who can issue invoices.</p>}
      <Card className="mt-3">
        <h2 className="mb-2 text-lg font-medium">Payments</h2>
        {payments.length === 0 ? <p className="text-sm text-taupe">No payments yet.</p> : (
          <ul className="divide-y divide-ink/5">{payments.map((p) => <li key={p.id} className="flex flex-wrap items-baseline justify-between gap-x-4 py-2.5 text-sm"><span className="min-w-0 break-words"><b className="font-medium">{p.kind === "refund" ? "Refund" : "Payment"}</b> <span className="text-taupe">{niceDate(p.paidOn)} · {p.methodLabel}{p.reference ? ` · ${p.reference}` : ""} · {p.byName}{p.note ? ` · ${p.note}` : ""}</span></span><span className={`font-semibold tabular-nums ${p.kind === "refund" ? "text-danger" : ""}`}>{p.kind === "refund" ? "-" : ""}{formatKes(p.amount)}</span></li>)}</ul>
        )}
      </Card>
      {inv.status === "draft" && canDelete && <DeletePanel kind="invoice" recordId={inv.id} name={`Draft invoice ${inv.dueOn} ${(inv.total / 100).toFixed(2)}`} setErr={() => {}} onGone={() => router.navigate({ to: "/dashboard/billing" })} />}
    </>
  );
}
