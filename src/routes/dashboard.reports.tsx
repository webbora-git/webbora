import { createFileRoute, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { exportBackup, exportCsv, getReport } from "@/dashboard/api/reports.functions";
import { formatKes } from "@/dashboard/lib/money";
import { niceDate, dayText } from "@/dashboard/components/renewal-bits";
import { Btn, Card, Notice, PageTitle, Stat, message, useReauth } from "@/dashboard/components/ui";

export const Route = createFileRoute("/dashboard/reports")({
  staticData: { sitemap: false },
  beforeLoad: ({ context }) => { if (!context.me?.caps.includes("billing.report")) throw redirect({ to: "/dashboard" }); },
  loader: () => getReport(),
  component: Reports,
});

const SETS = [["clients", "Clients"], ["invoices", "Invoices"], ["payments", "Payments"], ["contracts", "Contracts"], ["renewals", "Renewals"]] as const;
const label = (m: string) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString("en-KE", { month: "short", year: "2-digit", timeZone: "UTC" });

function Reports() {
  const r = Route.useLoaderData(), reauth = useReauth();
  const [err, setErr] = useState(""), [busy, setBusy] = useState("");
  const max = Math.max(1, ...r.months.flatMap((m) => [m.billed, m.collected]));
  const save = (text: string, filename: string, type: string) => {
    const url = URL.createObjectURL(new Blob([text], { type })), a = document.createElement("a");
    a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const backup = async () => { setErr(""); setBusy("backup"); try { const o = await reauth(() => exportBackup()); save(o.json, o.filename, "application/json"); } catch (e) { setErr(message(e)); } finally { setBusy(""); } };
  const download = async (set: (typeof SETS)[number][0]) => {
    setErr(""); setBusy(set);
    try {
      const out = await reauth(() => exportCsv({ data: { set } }));
      if (!out) return;
      const url = URL.createObjectURL(new Blob([out.csv], { type: "text/csv;charset=utf-8" })), a = document.createElement("a");
      a.href = url; a.download = out.filename; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) { setErr(message(e)); } finally { setBusy(""); }
  };
  const ag = r.aging;
  return (
    <>
      <PageTitle title="Reports" />
      {err && <div className="mb-3"><Notice>{err}</Notice></div>}
      <div className="mb-3 grid gap-3 sm:grid-cols-3">
        <Stat label="Outstanding" value={formatKes(r.outstanding)} /><Stat label="Overdue" value={formatKes(r.overdue)} /><Stat label="Signed contracts" value={formatKes(r.contracts.signedValue)} hint={`${formatKes(r.contracts.unbilled)} not yet earned`} />
      </div>
      <Card className="mb-3">
        <h2 className="mb-1 text-lg font-medium">Billed and collected, last 6 months</h2>
        <p className="mb-3 text-sm text-taupe">Collected is payments received minus refunds, by the date paid.</p>
        <div className="overflow-x-auto"><table className="w-full min-w-[28rem] text-sm tabular-nums">
          <thead><tr className="text-left text-taupe"><th className="py-1 pr-3 font-medium">Month</th><th className="py-1 pr-3 font-medium">Billed</th><th className="py-1 pr-3 font-medium">Collected</th><th className="w-1/3 py-1 font-medium"><span className="sr-only">Bar</span></th></tr></thead>
          <tbody>{r.months.map((m) => (
            <tr key={m.month} className="border-t border-ink/5"><td className="py-2 pr-3">{label(m.month)}</td><td className="py-2 pr-3">{formatKes(m.billed)}</td><td className="py-2 pr-3">{formatKes(m.collected)}</td>
              <td className="py-2"><div className="h-2 rounded-full bg-ink/10" aria-hidden="true"><div className="h-2 rounded-full bg-violet" style={{ width: `${Math.max(0, (m.collected / max) * 100)}%` }} /></div></td></tr>
          ))}</tbody>
        </table></div>
      </Card>
      <div className="mb-3 grid gap-3 lg:grid-cols-2">
        <Card>
          <h2 className="mb-2 text-lg font-medium">Money owed, by age</h2>
          <dl className="grid gap-1 text-sm tabular-nums">{([["Not yet due", ag.current], ["1 to 30 days late", ag.d1_30], ["31 to 60 days late", ag.d31_60], ["Over 60 days late", ag.d60]] as const).map(([k, v]) => <div key={k} className="flex justify-between"><dt className="text-taupe">{k}</dt><dd className="font-medium">{formatKes(v)}</dd></div>)}</dl>
        </Card>
        <Card>
          <h2 className="mb-2 text-lg font-medium">Contracts and clients</h2>
          <dl className="grid gap-1 text-sm">
            <div className="flex justify-between"><dt className="text-taupe">Drafts / waiting for signature / signed</dt><dd className="font-medium">{r.contracts.draft} / {r.contracts.sent} / {r.contracts.signed}</dd></div>
            <div className="flex justify-between"><dt className="text-taupe">Phases done</dt><dd className="font-medium">{r.contracts.phasesDone} of {r.contracts.phasesAll}</dd></div>
            <div className="flex justify-between"><dt className="text-taupe">Active / paused / leads</dt><dd className="font-medium">{r.clients["active"] ?? 0} / {r.clients["paused"] ?? 0} / {r.clients["lead"] ?? 0}</dd></div>
          </dl>
        </Card>
      </div>
      <Card className="mb-3">
        <h2 className="mb-2 text-lg font-medium">Renewing in the next 30 days</h2>
        {r.renewals.length === 0 ? <p className="text-sm text-taupe">Nothing due.</p> : <ul className="divide-y divide-ink/5">{r.renewals.map((x, i) => <li key={i} className="flex flex-wrap justify-between gap-x-4 py-2.5 text-sm"><span className="min-w-0 break-all"><b className="font-medium">{x.name}</b> <span className="text-taupe">{x.kind} · {x.client}</span></span><span className="text-taupe">{niceDate(x.expiresOn)} · {dayText(x.days)}</span></li>)}</ul>}
      </Card>
      {r.canExport && (
        <Card>
          <h2 className="mb-1 text-lg font-medium">Export</h2>
          <p className="mb-3 text-sm text-taupe">Downloads a spreadsheet file (CSV) of the clients you can see. Each export is logged.</p>
          <div className="flex flex-wrap gap-2">{SETS.map(([k, v]) => <Btn key={k} tone="light" disabled={!!busy} onClick={() => void download(k)}>{busy === k ? "Preparing…" : v}</Btn>)}</div>
          {r.canBackup && <><h3 className="mb-1 mt-5 text-base font-medium">Full backup</h3>
          <p className="mb-3 text-sm text-taupe">Everything in one file, without passwords or two-step secrets. Keep it somewhere safe.</p>
          <Btn tone="light" disabled={!!busy} onClick={() => void backup()}>{busy === "backup" ? "Preparing…" : "Download backup"}</Btn></>}
        </Card>
      )}
    </>
  );
}
