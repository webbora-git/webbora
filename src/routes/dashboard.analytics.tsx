import { createFileRoute, Link, redirect, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { getAnalytics } from "@/dashboard/api/analytics.functions";
import { niceDate } from "@/dashboard/components/renewal-bits";
import { Card, PageTitle, Stat, when } from "@/dashboard/components/ui";

export const Route = createFileRoute("/dashboard/analytics")({
  staticData: { sitemap: false },
  validateSearch: (s: Record<string, unknown>): { days?: 7 | 30 | 90 | undefined } => ({ days: s["days"] === 7 || s["days"] === 30 || s["days"] === 90 ? s["days"] : undefined }),
  beforeLoad: ({ context }) => { if (!context.me?.caps.includes("analytics.view")) throw redirect({ to: "/dashboard" }); },
  loaderDeps: ({ search }) => ({ days: search.days ?? 30 }),
  loader: ({ deps }) => getAnalytics({ data: { days: deps.days } }),
  component: Analytics,
});

type Pt = { day: string; n: number };
/** Daily bars. Each bar carries its date and value in a tooltip and the whole chart has a text summary. */
function Bars({ data, label, tone = "bg-violet" }: { data: Pt[]; label: string; tone?: string }) {
  const max = Math.max(1, ...data.map((p) => p.n)), total = data.reduce((a, p) => a + p.n, 0);
  return (
    <figure className="m-0">
      <div role="img" aria-label={`${label}: ${total} in ${data.length} days`} className="flex h-28 items-end gap-[2px]">
        {data.map((p) => <div key={p.day} title={`${niceDate(p.day)}: ${p.n}`} className={`min-w-[2px] flex-1 rounded-t ${tone}`} style={{ height: `${Math.max(p.n ? 4 : 1, (p.n / max) * 100)}%`, opacity: p.n ? 1 : 0.2 }} />)}
      </div>
      <figcaption className="mt-1 flex justify-between text-xs text-taupe"><span>{niceDate(data[0]!.day)}</span><span>{niceDate(data[data.length - 1]!.day)}</span></figcaption>
    </figure>
  );
}

function Rank({ title, rows, empty = "Nothing yet.", fmt = (k: string) => k }: { title: string; rows: { key: string; n: number }[]; empty?: string; fmt?: (k: string) => string }) {
  const max = Math.max(1, ...rows.map((r) => r.n));
  return (
    <Card>
      <h3 className="mb-3 text-base font-medium">{title}</h3>
      {rows.length === 0 ? <p className="text-sm text-taupe">{empty}</p> : (
        <ul className="grid gap-2">{rows.map((r) => (
          <li key={r.key} className="text-sm"><div className="flex justify-between gap-3"><span className="min-w-0 break-all">{fmt(r.key)}</span><span className="font-medium tabular-nums">{r.n}</span></div><div className="mt-1 h-1.5 rounded-full bg-ink/10" aria-hidden="true"><div className="h-1.5 rounded-full bg-violet" style={{ width: `${(r.n / max) * 100}%` }} /></div></li>
        ))}</ul>
      )}
    </Card>
  );
}

const ACTION: Record<string, string> = { "contract.sent": "Contract sent", "contract.signed": "Contract signed", "contract.phase": "Phase updated", "contract.saved": "Contract saved", "invoice.issued": "Invoice issued", "payment.recorded": "Payment recorded", "client.created": "Client added", "client.updated": "Client updated" };
const pretty = (a: string) => ACTION[a] ?? a.replace(/[._]/g, " ").replace(/^./, (c) => c.toUpperCase());
const section = (k: string) => (k === "" ? "Overview" : k.replace(/^./, (c) => c.toUpperCase()));
const pagePath = (p: string) => (p === "/" ? "Home" : p);
const country = (c: string) => { try { return new Intl.DisplayNames(["en"], { type: "region" }).of(c) ?? c; } catch { return c; } };

function Analytics() {
  const d = Route.useLoaderData(), router = useRouter();
  const [tab, setTab] = useState<"site" | "usage" | "users" | "activity">("site");
  const pick = (days: 7 | 30 | 90) => void router.navigate({ to: "/dashboard/analytics", search: { days } });
  const tabs = [["site", "Website"], ["usage", "Dashboard usage"], ["users", "Users"], ["activity", "Activity log"]] as const;
  return (
    <>
      <PageTitle title="Analytics">
        <div role="group" aria-label="Period" className="flex gap-1 rounded-full bg-ink/[0.06] p-1">
          {([7, 30, 90] as const).map((n) => <button key={n} type="button" aria-pressed={d.days === n} onClick={() => pick(n)} className={`h-9 rounded-full px-4 text-sm font-semibold ${d.days === n ? "bg-ink text-cream" : "text-taupe"}`}>{n} days</button>)}
        </div>
      </PageTitle>
      <div role="tablist" aria-label="Analytics sections" className="mb-4 flex flex-wrap gap-2">
        {tabs.map(([k, l]) => <button key={k} role="tab" type="button" aria-selected={tab === k} onClick={() => setTab(k)} className={`h-10 rounded-full px-4 text-sm font-semibold ${tab === k ? "bg-ink text-cream" : "bg-ink/[0.06] text-taupe"}`}>{l}</button>)}
      </div>

      {tab === "site" && (
        <div className="grid gap-3">
          <div className="grid gap-3 sm:grid-cols-4"><Stat label="Visitors" value={String(d.site.visitors)} /><Stat label="Page views" value={String(d.site.views)} /><Stat label="Views per visitor" value={String(d.site.perVisitor)} /><Stat label="Came directly" value={`${d.site.directShare}%`} /></div>
          <Card><h2 className="mb-3 text-lg font-medium">Page views each day</h2><Bars data={d.site.byDay.map((p) => ({ day: p.day, n: p.views }))} label="Page views" /></Card>
          <Card><h2 className="mb-3 text-lg font-medium">Visitors each day</h2><Bars data={d.site.byDay.map((p) => ({ day: p.day, n: p.visitors }))} label="Visitors" tone="bg-ink" /></Card>
          <div className="grid gap-3 lg:grid-cols-2"><Rank title="Top pages" rows={d.site.topPages} fmt={pagePath} /><Rank title="Where visitors came from" rows={d.site.referrers} empty="Everyone came directly so far." /><Rank title="Devices" rows={d.site.devices} /><Rank title="Countries" rows={d.site.countries} fmt={country} /></div>
          <p className="text-xs text-taupe">No cookies are used and no IP address is stored. A visitor is a one-way code that changes every day, so the same person on two days counts twice.</p>
        </div>
      )}

      {tab === "usage" && (
        <div className="grid gap-3">
          <div className="grid gap-3 sm:grid-cols-4"><Stat label="Active users" value={`${d.usage.activeUsers} of ${d.usage.totalUsers}`} /><Stat label="Dashboard page views" value={String(d.usage.views)} /><Stat label="Sign-ins" value={String(d.usage.signins)} /><Stat label="Failed sign-ins" value={String(d.usage.failedSignins)} /></div>
          <Card><h2 className="mb-3 text-lg font-medium">Sign-ins each day</h2><Bars data={d.usage.signinsByDay} label="Sign-ins" /></Card>
          <Rank title="Most used sections" rows={d.usage.sections} fmt={section} empty="No dashboard visits recorded yet." />
        </div>
      )}

      {tab === "users" && (
        <Card>
          <h2 className="mb-3 text-lg font-medium">People and how they use it</h2>
          <div className="overflow-x-auto"><table className="w-full min-w-[40rem] text-sm tabular-nums">
            <thead><tr className="text-left text-taupe"><th className="py-1 pr-3 font-medium">Name</th><th className="py-1 pr-3 font-medium">Role</th><th className="py-1 pr-3 font-medium">Last sign-in</th><th className="py-1 pr-3 text-right font-medium">Sign-ins</th><th className="py-1 pr-3 text-right font-medium">Pages</th><th className="py-1 pr-3 text-right font-medium">Actions</th><th className="py-1 font-medium">Two-factor</th></tr></thead>
            <tbody>{d.users.map((u) => (
              <tr key={u.id} className="border-t border-ink/5"><td className="py-2 pr-3">{u.name}{u.status !== "active" && <span className="text-taupe"> · {u.status}</span>}</td><td className="py-2 pr-3 text-taupe">{u.role.replace(/_/g, " ")}</td><td className="py-2 pr-3">{when(u.lastSignIn)}</td><td className="py-2 pr-3 text-right">{u.signins}</td><td className="py-2 pr-3 text-right">{u.pages}</td><td className="py-2 pr-3 text-right">{u.actions}</td><td className="py-2">{u.twoFactor ? "On" : "Off"}</td></tr>
            ))}</tbody>
          </table></div>
        </Card>
      )}

      {tab === "activity" && (
        <div className="grid gap-3">
          <div className="grid gap-3 sm:grid-cols-3"><Stat label="Logged actions" value={String(d.activity.total)} /><Stat label="Denied or failed" value={String(d.activity.problems)} /><Stat label="Per day on average" value={String(Math.round(d.activity.total / d.days))} /></div>
          <Card><h2 className="mb-3 text-lg font-medium">Activity each day</h2><Bars data={d.activity.byDay} label="Logged actions" /></Card>
          <div className="grid gap-3 lg:grid-cols-2"><Rank title="What people did" rows={d.activity.actions} fmt={pretty} /><Rank title="Who was busiest" rows={d.activity.actors} /></div>
          <p className="text-sm"><Link to="/dashboard/audit" className="text-violet underline">Open the full audit log</Link></p>
        </div>
      )}
    </>
  );
}
