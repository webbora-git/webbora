import { Fragment, type CSSProperties } from "react";
import { ArrowUpRight, BookOpen } from "lucide-react";
import { paintings } from "@/lib/site-images";
import { featured, more, displayDomain, type CaseStudy } from "@/lib/portfolio";
import { PageHero, SplitBtn, useCardStack } from "@/components/site-ui";
import { experienceYears } from "@/lib/site-facts";

const figures = [
  { k: "Projects", n: "120+", l: "projects delivered for businesses across Kenya." },
  { k: "Repeat clients", n: "98%", l: "of our clients come back to us for their next project." },
  { k: "Experience", n: `${experienceYears} years`, l: "of building websites, apps and business systems." },
];

function Intro() {
  return (
    <>
      <PageHero img={paintings.valley} title={<>Our Portfolio</>} description={<p>These are live platforms that people use every day. We designed and built them, and we still look after most of them.</p>} cta="Start a project" />
      <section className="mx-auto w-[var(--site-w)] max-w-full pt-[clamp(2rem,4vw,3.5rem)] pb-[clamp(2rem,4vw,3rem)]">
        <div className="grid gap-5 md:grid-cols-3">
          {figures.map((f, i) => (
            <div key={f.k} className="reveal glass-tile figure-tile" style={{ transitionDelay: `${i * 120}ms` }}>
              <div className="flex items-center justify-between"><span className="glass-tile-num">{String(i + 1).padStart(2, "0")}</span><span className="glass-tile-chip">{f.k}</span></div>
              <div>
                <p className="figure-tile-num">{f.n}</p>
                <p className="figure-tile-label">{f.l}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

/** A live-site link styled like the home page's split button. */
function LiveLink({ url }: { url: string }) {
  return (
    <a href={url} target="_blank" rel="noreferrer" className="btn-split" data-tone="dark">
      <span>Visit live site</span>
      <span className="btn-split-box"><ArrowUpRight className="h-4 w-4" /></span>
    </a>
  );
}

/** A second button beside the live link, for projects that publish documentation. */
function DocsLink({ url }: { url: string }) {
  return (
    <a href={url} {...(/^https?:/.test(url) ? { target: "_blank", rel: "noreferrer" } : {})} className="btn-split" data-tone="light">
      <span>Documentation</span>
      <span className="btn-split-box"><BookOpen className="h-4 w-4" /></span>
    </a>
  );
}

/* Featured client work: the same stacked cards as the products on the home page */
function Featured() {
  const stackRef = useCardStack();
  return (
    <section id="featured" className="panel sec-day mt-[clamp(4rem,8vw,7rem)]">
      <div className="relative mx-auto w-[var(--site-w)] max-w-full pt-[clamp(6rem,11vw,10rem)] pb-[clamp(3rem,5.5vw,5rem)]">
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="reveal display-title">Featured case studies</h2>
          <p className="reveal lede mx-auto mt-6 max-w-xl">All three are live right now, so don't just take our word for it. Click through and have a look around.</p>
        </div>
        <div ref={stackRef} className="prod-stack mt-[clamp(3rem,6vw,5rem)]">
          {featured.map((p, i) => (
            <Fragment key={p.name}>{i > 0 && <div className="prod-veil" aria-hidden="true" style={{ "--i": i } as CSSProperties} />}<article className="prod-card" data-tone={i} style={{ "--i": i } as CSSProperties}>
              <div className="prod-card-copy">
                <div className="flex items-start justify-between gap-4">
                  <span className="prod-card-num" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                  <span className="prod-card-kicker"><span className="prod-card-dot" />{p.kind}</span>
                </div>
                <h3 className="prod-card-title">{p.name}</h3>
                <p className="prod-card-lead">{p.lead} <span className="day-muted">{p.detail}</span></p>
                <div className="prod-card-foot">
                  {p.url && <p className="prod-card-meta"><span>Live at</span><a href={p.url} target="_blank" rel="noreferrer" className="underline-offset-4 hover:underline">{displayDomain(p.url)}</a></p>}
                  <div className="flex flex-wrap items-center gap-3">{p.url ? <LiveLink url={p.url} /> : <SplitBtn about={p.name}>Start a project</SplitBtn>}{p.docsUrl && <DocsLink url={p.docsUrl} />}</div>
                </div>
              </div>
              <div className="prod-card-media">
                <img src={p.img.src} alt={p.img.alt} width={1536} height={1024} loading="lazy" />
                <div className="prod-card-tags">{p.tags.map((t) => <span key={t} className="prod-tag">{t}</span>)}</div>
                <span className="prod-card-count" aria-hidden="true">{i + 1} / {featured.length}</span>
              </div>
            </article></Fragment>
          ))}
        </div>
      </div>
    </section>
  );
}

/* More work: the same card as the featured case studies; colours hand-picked from each photo */
const workTones: Record<string, [string, string]> = {
  "Mwangi Transporters": ["oklch(0.55 0.15 45)", "oklch(0.86 0.08 60)"],
  "Kilimani Dry Cleaners": ["oklch(0.58 0.09 220)", "oklch(0.92 0.04 210)"],
  "Eastlands Movers": ["oklch(0.38 0.09 260)", "oklch(0.88 0.07 80)"],
  "Tropika Juice Co.": ["oklch(0.66 0.17 55)", "oklch(0.9 0.1 85)"],
  "Tumaini Foundation": ["oklch(0.52 0.11 150)", "oklch(0.92 0.05 140)"],
  "Smash Burger House": ["oklch(0.5 0.16 30)", "oklch(0.87 0.09 70)"],
  "Limuru Greens": ["oklch(0.5 0.13 135)", "oklch(0.9 0.08 120)"],
};

function WorkCard({ p, i }: { p: CaseStudy; i: number }) {
  const [tone, soft] = workTones[p.name] ?? ["var(--iris-1)", "var(--peach)"];
  return (
    <article className="reveal work-card" style={{ "--tone": tone, "--tone-soft": soft } as CSSProperties}>
      <div className="prod-card-copy">
        <div className="flex items-start justify-between gap-4">
          <span className="prod-card-num" aria-hidden="true">{String(i + 4).padStart(2, "0")}</span>
          <span className="prod-card-kicker"><span className="prod-card-dot" />{p.kind}</span>
        </div>
        <h3 className="prod-card-title">{p.name}</h3>
        <p className="prod-card-lead">{p.lead} <span className="day-muted">{p.detail}</span></p>
        <div className="prod-card-foot">
          {p.url ? <LiveLink url={p.url} /> : <SplitBtn about={p.name}>Start a project</SplitBtn>}
        </div>
      </div>
      <div className="prod-card-media">
        <img src={p.img.src} alt={p.img.alt} width={1536} height={1024} loading="lazy" />
        <div className="prod-card-tags">{p.tags.map((t) => <span key={t} className="prod-tag">{t}</span>)}</div>
        {p.url && <span className="prod-card-count" aria-hidden="true">Live</span>}
      </div>
    </article>
  );
}

function MoreWork() {
  return (
    <section className="mx-auto w-[var(--site-w)] max-w-full pt-[clamp(3rem,5vw,4.5rem)] pb-[clamp(5rem,9vw,8rem)]">
      <div className="mx-auto max-w-2xl text-center">
        <h2 className="reveal display-title">More of our work</h2>
        <p className="reveal lede mx-auto mt-6 max-w-md">A few of the shops, service businesses and organisations that run on software we built with them.</p>
      </div>
      <div className="work-list mt-16">
        {more.map((p, i) => <WorkCard key={p.name} p={p} i={i} />)}
      </div>
      <div className="reveal mt-16 flex justify-center"><SplitBtn>Start your project</SplitBtn></div>
    </section>
  );
}

export function PortfolioSections() {
  return (
    <>
      <Intro />
      <Featured />
      <MoreWork />
    </>
  );
}
