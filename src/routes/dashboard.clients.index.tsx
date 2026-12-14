import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { Select } from "@/dashboard/components/overlay";
import { useEffect, useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { assignableMembers, listClients, saveClient, searchAll } from "@/dashboard/api/clients.functions";
import { Btn, Card, Chip, Field, Notice, PageTitle, inputCls, message } from "@/dashboard/components/ui";
import { ClientForm, EMPTY_CLIENT, statusTone } from "@/dashboard/components/client-form";

export const Route = createFileRoute("/dashboard/clients/")({
  staticData: { sitemap: false },
  beforeLoad: ({ context }) => { if (!context.me?.caps.includes("clients.view")) throw redirect({ to: "/dashboard" }); },
  loader: async ({ context }) => ({ ...(await listClients({ data: {} })), people: context.me!.caps.includes("clients.edit") ? (await assignableMembers()).members : [] }),
  component: Clients,
});

function Clients() {
  const first = Route.useLoaderData();
  const { me } = Route.useRouteContext();
  const router = useRouter();
  const canEdit = me!.caps.includes("clients.edit");
  const [q, setQ] = useState(""), [status, setStatus] = useState(""), [rows, setRows] = useState(first.clients), [hits, setHits] = useState<Awaited<ReturnType<typeof searchAll>>["hits"]>([]);
  const [adding, setAdding] = useState(false), [err, setErr] = useState("");
  useEffect(() => { setRows(first.clients); }, [first.clients]);
  useEffect(() => {
    const t = setTimeout(async () => {
      try {
        const [l, h] = await Promise.all([listClients({ data: { ...(q ? { q } : {}), ...(status ? { status: status as "lead" } : {}) } }), q.trim().length >= 2 ? searchAll({ data: { q } }) : Promise.resolve({ hits: [] })]);
        setRows(l.clients); setHits(h.hits.filter((x) => x.kind !== "Client"));
      } catch (e) { setErr(message(e)); }
    }, 200);
    return () => clearTimeout(t);
  }, [q, status]);
  return (
    <>
      <PageTitle title="Clients">{canEdit && <span className="flex gap-2"><Link to="/dashboard/onboard" className="inline-flex h-11 items-center rounded-xl bg-ink px-5 text-sm font-bold text-cream">Onboard a client</Link><Btn tone="light" onClick={() => setAdding(!adding)}>{adding ? "Close" : "Quick add"}</Btn></span>}</PageTitle>
      {err && <div className="mb-3"><Notice>{err}</Notice></div>}
      {adding && (
        <Card className="mb-3">
          <ClientForm people={first.people} initial={EMPTY_CLIENT} submitLabel="Create client" onSave={async (v) => { const r = await saveClient({ data: v }); await router.navigate({ to: "/dashboard/clients/$id", params: { id: r.id } }); }} />
        </Card>
      )}
      <Card className="mb-3">
        <div className="grid gap-3 sm:grid-cols-[1fr_12rem]">
          <Field label="Search everything"><input className={inputCls} type="search" placeholder="Client, contact, project, site or phone" value={q} onChange={(e) => setQ(e.target.value)} /></Field>
          <Field label="Status"><Select className={inputCls} value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All</option>{["lead", "active", "paused", "closed"].map((s) => <option key={s} value={s}>{s[0]!.toUpperCase() + s.slice(1)}</option>)}</Select></Field>
        </div>
      </Card>
      {rows.length === 0 ? <Card><p className="text-sm text-taupe">{q || status ? "No clients match." : "No clients yet."}</p></Card> : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {rows.map((c) => (
            <Link key={c.id} to="/dashboard/clients/$id" params={{ id: c.id }} className="block min-w-0 rounded-[1.5rem] transition hover:-translate-y-0.5 focus-visible:outline-2">
              <Card className="h-full">
                <div className="flex items-start justify-between gap-2"><p className="truncate text-base font-medium">{c.name}</p><Chip tone={statusTone(c.status)}>{c.status}</Chip></div>
                <p className="mt-1 truncate text-sm text-taupe">{c.email || c.phone || "No contact details yet"}</p>
                <p className="mt-4 text-xs text-taupe">{c.projects} projects · {c.sites} sites{c.assignedNames.length ? ` · ${c.assignedNames.join(", ")}` : ""}</p>
              </Card>
            </Link>
          ))}
        </div>
      )}
      {hits.length > 0 && (
        <Card className="mt-3">
          <h2 className="mb-2 text-lg font-medium">Also found</h2>
          <ul className="divide-y divide-ink/5">
            {hits.map((h, i) => <li key={i}><Link to="/dashboard/clients/$id" params={{ id: h.clientId }} className="flex flex-wrap items-baseline justify-between gap-2 py-2.5 text-sm"><span><Chip>{h.kind}</Chip> <b className="ml-1 font-medium">{h.title}</b></span><span className="truncate text-taupe">{h.sub}</span></Link></li>)}
          </ul>
        </Card>
      )}
    </>
  );
}
