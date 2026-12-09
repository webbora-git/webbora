import { createFileRoute, Link } from "@tanstack/react-router";
import { overview } from "@/dashboard/api/admin.functions";
import { listRenewals, portalOverview } from "@/dashboard/api/renewals.functions";
import { BandChip, niceDate } from "@/dashboard/components/renewal-bits";
import { Card, PageTitle, Stat, when } from "@/dashboard/components/ui";

const SEE = ["domains.view", "hosting.view", "reminders.view"];
export const Route = createFileRoute("/dashboard/")({
  staticData: { sitemap: false },
  loader: async ({ context }) => {
    const me = context.me!;
    if (me.role.startsWith("client_")) return { mode: "client" as const, portal: await portalOverview() };
    const staff = await overview();
    const due = SEE.some((c) => me.caps.includes(c as never)) ? (await listRenewals({ data: { within: 90 } })).renewals : [];
    return { mode: "staff" as const, o: staff, due };
  },
  component: Overview,
});

type Row = { id: string; name: string; kindLabel: string; clientName: string; expiresOn: string; days: number; band: "expired" | "urgent" | "soon" | "ok" };
function RenewalList({ rows, empty, showClient }: { rows: Row[]; empty: string; showClient: boolean }) {
  if (!rows.length) return <p className="text-sm text-taupe">{empty}</p>;
  return (
    <ul className="divide-y divide-ink/5">
      {rows.map((r) => <li key={r.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2.5 text-sm"><span className="min-w-0 break-all"><b className="font-medium">{r.name}</b> <span className="text-taupe">{r.kindLabel}{showClient ? ` · ${r.clientName}` : ""} · {niceDate(r.expiresOn)}</span></span><BandChip band={r.band} days={r.days} /></li>)}
    </ul>
  );
}

function Overview() {
  const d = Route.useLoaderData();
  const { me } = Route.useRouteContext();
  if (d.mode === "client") {
    const p = d.portal;
    return (
      <>
        <PageTitle title="Overview" />
        <Card className="mb-3"><p className="text-sm text-taupe">Your account</p><p className="mt-1 text-xl font-bold">{p.client?.name ?? "Not linked to a client yet"}</p></Card>
        <Card><h2 className="mb-3 text-lg font-medium">Your renewals</h2><RenewalList rows={p.renewals} empty="Nothing is being tracked for you yet." showClient={false} /></Card>
        <p className="mt-4 text-sm text-taupe">Reminders about your domains and hosting appear under <Link to="/dashboard/notifications" className="text-violet">Notifications</Link>.</p>
      </>
    );
  }
  const o = d.o;
  const kpis = [{ label: "Active members", v: o.members }, { label: "Signed-in sessions", v: o.sessions }, { label: "Renewals due in 30 days", v: d.due.filter((r) => r.days <= 30).length }];
  return (
    <>
      <PageTitle title="Overview" />
      <div className="grid gap-3 sm:grid-cols-3">{kpis.map((k) => <Stat key={k.label} label={k.label} value={k.v} />)}</div>
      {SEE.some((c) => me!.caps.includes(c as never)) && (
        <Card className="mt-3">
          <div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-medium">Renewals in the next 90 days</h2><Link to="/dashboard/renewals" className="text-sm text-violet">All renewals</Link></div>
          <RenewalList rows={d.due.slice(0, 8)} empty="Nothing is due in the next 90 days." showClient />
        </Card>
      )}
      <Card className="mt-3">
        <div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-medium">Recent activity</h2>{me!.caps.includes("audit.view") && <Link to="/dashboard/audit" className="text-sm text-violet">All activity</Link>}</div>
        {o.recent.length === 0 ? <p className="text-sm text-taupe">{me!.caps.includes("audit.view") ? "Nothing recorded yet." : "Activity is visible to roles that can view the audit log."}</p> : (
          <ul className="divide-y divide-ink/5">
            {o.recent.map((r) => <li key={r._id} className="flex flex-wrap items-baseline justify-between gap-x-4 py-2.5 text-sm"><span><b className="font-medium">{r.memberName}</b> <span className="text-taupe">{r.action}</span> {r.target}</span><span className="text-xs text-taupe">{when(r.at)}</span></li>)}
          </ul>
        )}
      </Card>
      <p className="mt-4 text-sm text-taupe">Contracts and maintenance arrive in the next phase.</p>
    </>
  );
}
