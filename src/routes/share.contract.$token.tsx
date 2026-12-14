import { createFileRoute } from "@tanstack/react-router";
import { sharedContract } from "@/dashboard/api/contracts.functions";
import { FEE_KINDS } from "@/dashboard/lib/contracts";
import { formatKes } from "@/dashboard/lib/money";
import { BRAND } from "@/lib/brand";

export const Route = createFileRoute("/share/contract/$token")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: `Contract · ${BRAND}` }, { name: "robots", content: "noindex, nofollow, noarchive" }, { name: "referrer", content: "no-referrer" }] }),
  loader: ({ params }) => sharedContract({ data: { token: params.token } }),
  component: SharedContract,
});

const day = (iso: string) => new Date(iso).toLocaleDateString("en-KE", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Nairobi" });

function SharedContract() {
  const c = Route.useLoaderData();
  if (!c.found) {
    return (
      <main className="grid min-h-screen place-items-center bg-surface px-4 text-ink">
        <div className="max-w-md rounded-3xl bg-paper p-8 text-center ring-1 ring-ink/10">
          <h1 className="font-display text-2xl font-medium">This link is no longer active</h1>
          <p className="mt-3 text-sm text-taupe">It may have expired or been switched off. Ask the sender for a new link.</p>
        </div>
      </main>
    );
  }
  return (
    <main className="min-h-screen bg-surface px-4 py-10 text-ink">
      <article className="mx-auto max-w-3xl space-y-6">
        <header>
          <p className="text-xs uppercase tracking-[0.14em] text-taupe">{BRAND} · read-only copy</p>
          <h1 className="mt-2 break-words font-display text-3xl font-medium tracking-[-0.03em] sm:text-4xl">{c.title}</h1>
          <p className="mt-2 text-sm text-taupe">Prepared for {c.clientName} · {c.status === "signed" ? "Signed" : c.status === "sent" ? "Waiting for signature" : c.status === "superseded" ? "Replaced by a newer version" : "Draft"} · link valid until {day(c.expiresAt)}</p>
        </header>
        {c.scope.length > 0 && <section className="rounded-3xl bg-paper p-6 ring-1 ring-ink/10"><h2 className="text-lg font-medium">What is included</h2><ul className="mt-3 list-disc space-y-1 pl-5 text-sm">{c.scope.map((s, i) => <li key={i}>{s}</li>)}</ul></section>}
        <section className="rounded-3xl bg-paper p-6 ring-1 ring-ink/10">
          <h2 className="text-lg font-medium">Phases and payments</h2>
          <ol className="mt-3 divide-y divide-ink/10">{c.phases.map((p, i) => (
            <li key={i} className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 py-3 text-sm"><div className="min-w-0"><p className="font-medium">{p.name}</p>{p.description && <p className="text-taupe">{p.description}</p>}{p.dueOn && <p className="text-taupe">Due {day(p.dueOn)}</p>}</div><p className="tabular-nums font-medium">{formatKes(p.amount)}</p></li>
          ))}</ol>
          <p className="mt-3 flex justify-between border-t border-ink/10 pt-3 text-sm font-medium"><span>Total</span><span className="tabular-nums">{formatKes(c.total)}</span></p>
        </section>
        {c.fees.length > 0 && <section className="rounded-3xl bg-paper p-6 ring-1 ring-ink/10"><h2 className="text-lg font-medium">Other fees</h2><ul className="mt-3 space-y-2 text-sm">{c.fees.map((f, i) => <li key={i} className="flex justify-between gap-4"><span>{f.label} <span className="text-taupe">· {FEE_KINDS[f.kind]}</span></span><span className="tabular-nums">{formatKes(f.amount)}</span></li>)}</ul></section>}
        <section className="rounded-3xl bg-paper p-6 ring-1 ring-ink/10"><h2 className="text-lg font-medium">Terms</h2><div className="mt-3 space-y-4 text-sm">{c.terms.map((t, i) => <div key={i}><h3 className="font-medium">{i + 1}. {t.heading}</h3><p className="mt-1 whitespace-pre-line text-taupe">{t.body}</p></div>)}</div></section>
        {c.signedBy && <p className="rounded-2xl bg-paper p-4 text-sm ring-1 ring-ink/10">Signed by {c.signedBy.name} on {day(c.signedBy.at)}.</p>}
        <p className="text-center text-xs text-taupe">To sign, sign in to your dashboard with the details you were given.</p>
      </article>
    </main>
  );
}
