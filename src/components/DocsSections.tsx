import { Fragment, useEffect, useState, type ReactNode } from "react";
import { groups, guideLede, guideTitle, type Block } from "@/lib/docs-content";

/** **bold** and `code` inside a line of documentation text. */
function Inline({ t }: { t: string }) {
  return <>{t.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((x, i) => (x.startsWith("**") ? <strong key={i} className="font-semibold">{x.slice(2, -2)}</strong> : x.startsWith("`") ? <code key={i} className="rounded bg-ink/[0.06] px-1.5 py-0.5 text-[0.88em]">{x.slice(1, -1)}</code> : <Fragment key={i}>{x}</Fragment>))}</>;
}

function Blocks({ b }: { b: Block }): ReactNode {
  if ("p" in b) return <p className="leading-[1.75]"><Inline t={b.p} /></p>;
  if ("h3" in b) return <h3 className="pt-2 text-lg font-bold">{b.h3}</h3>;
  if ("ul" in b) return <ul className="list-disc space-y-2 pl-5 leading-[1.7] marker:text-ink/40">{b.ul.map((t) => <li key={t}><Inline t={t} /></li>)}</ul>;
  if ("ol" in b) return <ol className="list-decimal space-y-2 pl-5 leading-[1.7] marker:font-semibold">{b.ol.map((t) => <li key={t}><Inline t={t} /></li>)}</ol>;
  if ("note" in b) return <p className="rounded-2xl border border-ink/10 bg-ink/[0.035] px-5 py-4 text-[0.95rem] leading-relaxed"><Inline t={b.note} /></p>;
  if ("table" in b) {
    return (
      <div className="overflow-x-auto rounded-2xl border border-ink/10">
        <table className="w-full min-w-[34rem] border-collapse text-left text-[0.92rem]">
          <thead><tr className="bg-ink/[0.04]">{b.table.head.map((h) => <th key={h} scope="col" className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
          <tbody>{b.table.rows.map((r, i) => <tr key={i} className="border-t border-ink/10 align-top">{r.map((c, j) => <td key={j} className="px-4 py-3 leading-relaxed"><Inline t={c} /></td>)}</tr>)}</tbody>
        </table>
      </div>
    );
  }
  const cls = "w-full rounded-2xl border border-ink/10 shadow-sm";
  return (
    <figure>
      {/* Two pictures, one per theme, so the screenshot always matches the theme the reader has chosen. */}
      <img src={`${b.shot.file}-light.png`} alt={b.shot.alt} loading="lazy" className={`${cls} dark:hidden`} />
      <img src={`${b.shot.file}-dark.png`} alt={b.shot.alt} loading="lazy" className={`${cls} hidden dark:block`} />
      <figcaption className="mt-2 text-center text-sm text-ink/55">{b.shot.alt}</figcaption>
    </figure>
  );
}

/** The documentation page: its own plain frame, a grouped contents list that follows you, and long-form sections like a case study. */
export function DocsSections() {
  const [active, setActive] = useState(""), [show, setShow] = useState(false);
  useEffect(() => {
    const els = groups.flatMap((g) => g.sections).map((s) => document.getElementById(s.id)).filter((e): e is HTMLElement => !!e);
    const io = new IntersectionObserver((es) => { const v = es.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]; if (v) setActive(v.target.id); }, { rootMargin: "-10% 0px -75% 0px" });
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, []);
  let n = 0;
  return (
    <div className="min-h-dvh bg-surface font-sans text-ink">
      <header className="border-b border-ink/10 bg-paper/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4">
          <span className="text-base font-bold tracking-tight">IBMS</span>
          <a href="/portfolio" className="text-sm font-medium underline-offset-4 hover:underline">Back to portfolio</a>
        </div>
      </header>
      <div className="mx-auto max-w-6xl px-5 pb-6 pt-12 sm:pt-16">
        <p className="text-sm font-semibold uppercase tracking-[0.14em] text-ink/50">Documentation</p>
        <h1 className="mt-3 max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">{guideTitle}</h1>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-ink/65">{guideLede}</p>
      </div>
      <div className="mx-auto grid max-w-6xl gap-10 px-5 pb-20 pt-6 lg:grid-cols-[16rem_minmax(0,1fr)]">
        <nav aria-label="Contents" className="lg:sticky lg:top-6 lg:max-h-[calc(100dvh-3rem)] lg:self-start lg:overflow-y-auto lg:pr-2">
          <button type="button" aria-expanded={show} onClick={() => setShow(!show)} className="flex w-full items-center justify-between rounded-2xl border border-ink/10 bg-paper px-4 py-3 text-sm font-bold uppercase tracking-wide text-ink/60 lg:hidden">Contents<span aria-hidden>{show ? "−" : "+"}</span></button>
          <p className="mb-3 hidden text-sm font-bold uppercase tracking-wide text-ink/60 lg:block">Contents</p>
          <div className={`mt-4 space-y-5 lg:mt-0 lg:block ${show ? "" : "hidden"}`}>
            {(() => { let k = 0; return groups.map((g) => (
              <div key={g.title}>
                <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-ink/45">{g.title}</p>
                <ol className="space-y-0.5 text-[0.92rem]">
                  {g.sections.map((s) => { k++; return <li key={s.id}><a href={`#${s.id}`} onClick={() => setShow(false)} aria-current={active === s.id ? "true" : undefined} className={`flex gap-2 rounded-lg px-2 py-1.5 hover:bg-ink/5 ${active === s.id ? "bg-ink/[0.07] font-semibold" : "text-ink/70"}`}><span className="w-5 shrink-0 text-right tabular-nums text-ink/40">{k}</span><span>{s.h}</span></a></li>; })}
                </ol>
              </div>
            )); })()}
          </div>
        </nav>
        <main className="min-w-0 space-y-16">
          {groups.map((g) => (
            <div key={g.title} className="space-y-14">
              <p className="border-b border-ink/10 pb-2 text-sm font-bold uppercase tracking-[0.14em] text-ink/45">{g.title}</p>
              {g.sections.map((s) => {
                n++;
                return (
                  <section key={s.id} id={s.id} className="scroll-mt-8 space-y-5">
                    <h2 className="text-2xl font-bold tracking-tight sm:text-[1.7rem]"><span className="mr-2 text-ink/30 tabular-nums">{n}.</span>{s.h}</h2>
                    {s.blocks.map((b, i) => <Blocks key={i} b={b} />)}
                  </section>
                );
              })}
            </div>
          ))}
          <footer className="border-t border-ink/10 pt-6 text-sm text-ink/50">IBMS documentation</footer>
        </main>
      </div>
    </div>
  );
}
