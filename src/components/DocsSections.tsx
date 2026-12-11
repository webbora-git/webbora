import { guide, guideLede, guideTitle } from "@/lib/docs-content";

/** The readable Webbora guide: a contents list beside the sections, each with its screenshot. */
export function DocsSections() {
  return (
    <>
      <section className="page-hero legal-hero sec-pines legal-hero-pines">
        <div className="page-art" aria-hidden="true" />
        <div className="page-hero-body relative mx-auto w-[var(--site-w)] max-w-full pb-[clamp(2.5rem,4vw,3.5rem)]">
          <div className="mx-auto max-w-3xl text-center">
            <h1 className="reveal display-title mt-6">{guideTitle}</h1>
            <p className="reveal lede mx-auto mt-6 max-w-lg">{guideLede}</p>
          </div>
        </div>
      </section>
      <section className="mx-auto w-[var(--site-w)] max-w-full pb-14 pt-8 lg:pb-20">
        <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[14rem_minmax(0,1fr)]">
          <nav aria-label="Guide contents" className="lg:sticky lg:top-24 lg:self-start">
            <p className="mb-2 text-xs font-bold uppercase tracking-wide opacity-60">Contents</p>
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm lg:block lg:space-y-1">
              {guide.map((s) => <li key={s.id}><a href={`#${s.id}`} className="underline-offset-4 hover:underline">{s.h}</a></li>)}
            </ul>
          </nav>
          <div className="min-w-0 space-y-6">
            {guide.map((s) => (
              <article key={s.id} id={s.id} className="scroll-mt-24 rounded-2xl bg-white/70 p-6 shadow-sm ring-1 ring-black/5 sm:p-8">
                <h2 className="font-display text-[1.4rem] font-semibold tracking-tight">{s.h}</h2>
                <p className="mt-3 leading-relaxed">{s.intro}</p>
                {s.steps && <ol className="mt-4 list-decimal space-y-1.5 pl-5 leading-relaxed">{s.steps.map((t) => <li key={t}>{t}</li>)}</ol>}
                {s.notes && <div className="mt-4 space-y-2">{s.notes.map((t) => <p key={t} className="rounded-xl bg-black/[0.04] p-3 text-[0.92rem] leading-relaxed">{t}</p>)}</div>}
                {s.shot && <figure className="mt-5"><img src={s.shot.file} alt={s.shot.alt} loading="lazy" className="w-full rounded-xl ring-1 ring-black/10" /></figure>}
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
