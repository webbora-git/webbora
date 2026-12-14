import { createFileRoute, redirect } from "@tanstack/react-router";
import { Select } from "@/dashboard/components/overlay";
import { useState } from "react";
import { auditLog } from "@/dashboard/api/admin.functions";
import { Btn, Card, Chip, PageTitle, inputCls, message, when } from "@/dashboard/components/ui";

export const Route = createFileRoute("/dashboard/audit")({
  staticData: { sitemap: false },
  beforeLoad: ({ context }) => { if (!context.me?.caps.includes("audit.view")) throw redirect({ to: "/dashboard" }); }, loader: () => auditLog({ data: {} }), component: Audit });
type Row = Awaited<ReturnType<typeof auditLog>>["rows"][number];

function Audit() {
  const first = Route.useLoaderData();
  const [rows, setRows] = useState<Row[]>(first.rows), [next, setNext] = useState(first.next), [filter, setFilter] = useState(""), [err, setErr] = useState("");
  const load = async (reset: boolean, f = filter) => {
    try { const r = await auditLog({ data: { ...(reset || !next ? {} : { before: next }), ...(f ? { action: f } : {}) } }); setRows(reset ? r.rows : [...rows, ...r.rows]); setNext(r.next); setErr(""); } catch (e) { setErr(message(e)); }
  };
  return (
    <>
      <PageTitle title="Audit log">
        <Select aria-label="Filter by kind of action" className={`${inputCls} !w-auto`} value={filter} onChange={(e) => { setFilter(e.target.value); void load(true, e.target.value); }}>
          <option value="">Everything</option><option value="auth">Sign-ins and passwords</option><option value="member">Members</option><option value="role">Roles</option><option value="settings">Settings</option><option value="access">Denied attempts</option>
        </Select>
      </PageTitle>
      <p className="mb-4 max-w-2xl text-sm text-taupe">Every sensitive action is recorded here. Entries can be read but never edited or deleted.</p>
      {err && <p role="alert" className="mb-3 text-sm text-bad-ink">{err}</p>}
      <Card className="!p-0">
        {rows.length === 0 ? <p className="p-6 text-sm text-taupe">Nothing recorded for this filter.</p> : (
          <ul className="divide-y divide-ink/5">
            {rows.map((r) => (
              <li key={r._id} className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 px-5 py-3 text-sm">
                <div className="min-w-0"><p><b className="font-medium">{r.memberName}</b> <span className="font-mono text-[0.8rem] text-taupe">{r.action}</span></p>{(r.target || r.detail) && <p className="break-words text-taupe">{[r.target, r.detail].filter(Boolean).join(" · ")}</p>}</div>
                <div className="flex shrink-0 items-center gap-2"><Chip tone={r.result === "ok" ? "good" : r.result === "denied" ? "warn" : "bad"}>{r.result}</Chip><span className="text-xs text-taupe">{when(r.at)}{r.ip && ` · ${r.ip}`}</span></div>
              </li>
            ))}
          </ul>
        )}
      </Card>
      {next && <div className="mt-4 text-center"><Btn tone="light" onClick={() => void load(false)}>Load more</Btn></div>}
    </>
  );
}
