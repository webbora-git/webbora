import { createFileRoute, Link, redirect, useRouter } from "@tanstack/react-router";
import { Select } from "@/dashboard/components/overlay";
import { useEffect, useState } from "react";
import { listClients } from "@/dashboard/api/clients.functions";
import { createContract, listContracts, nearestContracts } from "@/dashboard/api/contracts.functions";
import { formatKes } from "@/dashboard/lib/money";
import { niceDate } from "@/dashboard/components/renewal-bits";
import { Btn, Card, Chip, Field, Notice, PageTitle, inputCls, message } from "@/dashboard/components/ui";

export const Route = createFileRoute("/dashboard/contracts/")({
  staticData: { sitemap: false },
  beforeLoad: ({ context }) => { const m = context.me; if (!m || !(m.caps.includes("contracts.view") || m.role === "client_owner")) throw redirect({ to: "/dashboard" }); },
  loader: async ({ context }) => ({ ...(await listContracts()), clients: context.me!.caps.includes("contracts.edit") ? (await listClients({ data: {} })).clients.map((c) => ({ id: c.id, name: c.name })) : [] }),
  component: Contracts,
});

export const STATUS_LABEL = { draft: "Draft", sent: "Waiting for signature", signed: "Signed", superseded: "Replaced" } as const;
export const StatusChip = ({ status }: { status: keyof typeof STATUS_LABEL }) => <Chip tone={status === "signed" ? "good" : status === "sent" ? "warn" : "plain"}>{STATUS_LABEL[status]}</Chip>;

type Match = Awaited<ReturnType<typeof nearestContracts>>[number];

function Contracts() {
  const d = Route.useLoaderData();
  const router = useRouter();
  const [open, setOpen] = useState(false), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const [clientId, setClientId] = useState(d.clients[0]?.id ?? ""), [pkg, setPkg] = useState<(typeof d.packages)[number]["key"]>("starter");
  const [matches, setMatches] = useState<Match[]>([]), [from, setFrom] = useState("");
  useEffect(() => {
    if (!open || !clientId) return;
    let live = true;
    nearestContracts({ data: { clientId, package: pkg } }).then((m) => { if (live) { setMatches(m); setFrom(""); } }).catch(() => { if (live) setMatches([]); });
    return () => { live = false; };
  }, [open, clientId, pkg]);
  const create = async () => {
    setBusy(true); setErr("");
    try { const r = await createContract({ data: { clientId, package: pkg, ...(from ? { copyFromId: from } : {}) } }); await router.navigate({ to: "/dashboard/contracts/$id", params: { id: r.id } }); } catch (e) { setErr(message(e)); } finally { setBusy(false); }
  };
  return (
    <>
      <PageTitle title="Contracts">{d.can.edit && d.clients.length > 0 && <Btn onClick={() => setOpen(!open)}>{open ? "Close" : "New contract"}</Btn>}</PageTitle>
      {err && <div className="mb-3"><Notice>{err}</Notice></div>}
      {open && (
        <Card className="mb-3">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Client"><Select className={inputCls} value={clientId} onChange={(e) => setClientId(e.target.value)}>{d.clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></Field>
            <Field label="Package"><Select className={inputCls} value={pkg} onChange={(e) => setPkg(e.target.value as typeof pkg)}>{d.packages.map((p) => <option key={p.key} value={p.key}>{p.name}{p.cents ? ` · ${formatKes(p.cents)}` : " · price agreed"}</option>)}</Select></Field>
          </div>
          <fieldset className="mt-4">
            <legend className="mb-2 text-sm font-semibold">Start from</legend>
            <label className="flex items-start gap-3 rounded-xl p-3 text-sm ring-1 ring-ink/10"><input type="radio" name="from" className="mt-1" checked={from === ""} onChange={() => setFrom("")} /><span><b className="font-medium">The pricing template</b><br /><span className="text-taupe">Built from the pricing page and split into four phases.</span></span></label>
            {matches.length > 0 && <p className="mb-2 mt-3 text-sm text-taupe">Nearest earlier contracts, best match first:</p>}
            <div className="grid gap-2">
              {matches.map((m) => (
                <label key={m.id} className="flex items-start gap-3 rounded-xl p-3 text-sm ring-1 ring-ink/10"><input type="radio" name="from" className="mt-1" checked={from === m.id} onChange={() => setFrom(m.id)} /><span className="min-w-0"><b className="font-medium">{m.title}</b> <span className="text-taupe">for {m.clientName} · {formatKes(m.total)} · {STATUS_LABEL[m.status]}</span></span></label>
              ))}
            </div>
          </fieldset>
          <div className="mt-4"><Btn disabled={busy || !clientId} onClick={() => void create()}>{busy ? "One moment…" : "Create and edit"}</Btn></div>
        </Card>
      )}
      <Card>
        {d.contracts.length === 0 ? <p className="text-sm text-taupe">{d.can.edit ? "No contracts yet. Create one for a client." : "Nothing here yet."}</p> : (
          <ul className="divide-y divide-ink/5">
            {d.contracts.map((c) => (
              <li key={c.id}><Link to="/dashboard/contracts/$id" params={{ id: c.id }} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3 text-sm">
                <span className="min-w-0"><b className="font-medium">{c.title}</b> <span className="text-taupe">{c.clientName} · updated {niceDate(c.updatedAt.slice(0, 10))}</span></span>
                <span className="flex items-center gap-3"><span className="font-semibold tabular-nums">{formatKes(c.total)}</span>{c.status === "signed" && <span className="text-taupe">{c.done}/{c.phases} phases</span>}<StatusChip status={c.status} /></span>
              </Link></li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
