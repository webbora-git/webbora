import { useEffect, useState, type CSSProperties , Fragment } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Check, Compass } from "lucide-react";
import { paintings, products, cases } from "@/lib/site-images";
import { ChatLink, PageArt, useCardStack } from "@/components/site-ui";
import { HeroRipples } from "@/components/HeroRipples";
import { Bold, magnet, unmagnet } from "@/components/SiteShell";
import { useHeroCycle } from "@/lib/hero-cycle";

/* ---------------- content ---------------- */
const steps = [
  {
    t: "Discover", time: "1 to 3 days", img: cases.clinics,
    d: "We start with a free call, then a short workshop to understand your goals, your customers and the tools you use now.",
    does: ["We ask how the work gets done in your business today, step by step", "We look at any website or system you already use", "We agree with you on what a good result looks like"],
    gets: ["A written plan of exactly what we're going to build", "A fixed price and a timeline", "A payment schedule, so you know when each payment is due"],
  },
  {
    t: "Design", time: "3 days to 2 weeks", img: products.websites,
    d: "You get a clickable design to try on your phone and laptop before we write any code.",
    does: ["We draw the pages and main screens you'll be using", "We add your logo, your colours and your content", "We make up to two rounds of changes after you've reviewed it"],
    gets: ["A clickable design that you've approved", "A checklist of the content we need from you", "A final plan for the build"],
  },
  {
    t: "Build", time: "1 to 10 weeks", img: products.webapps,
    d: "We build in short stretches and share a live link from the first week, so you can see the progress yourself.",
    does: ["We show you a demo every week on a live link", "We test everything on phones and on computers", "We connect M-Pesa, SMS and email if you need them"],
    gets: ["A live link where you can watch it come together", "A short update from us every week", "Your feedback built in as we go"],
  },
  {
    t: "Launch & scale", time: "Launch day, then ongoing", img: products.systems,
    d: "We put it live on your domain, train your team, and stay around if you want ongoing support.",
    does: ["We set up your domain, hosting and security", "We turn on backups and visitor stats", "We train your team and hand everything over"],
    gets: ["Your live website or system", "Full ownership of the code and the design", "Monthly support, if you want it"],
  },
];




const expect = [
  "One person you can deal with for the whole project",
  "A reply within minutes, and never later than 24 hours",
  "A demo and a short written update every week",
  "Plain language, with no technical jargon",
  "Full ownership of everything we build for you",
];

const need = [
  "A short call at the start, so you can tell us your goals",
  "Your logo, photos and text",
  "Your feedback after each weekly demo",
  "One person who can approve decisions quickly",
  "Access to any tools we need to connect to",
];


/* ---------------- 1. Intro — painted peaks, headline and panel follow the active step ---------------- */
const heroTitles: [string, string][] = [
  ["We do it in four steps,", "with no surprises."],
  ["You get to see the design", "before we build anything."],
  ["You'll see real progress", "every single week."],
  ["We launch your project", "and stay with you afterwards."],
];
function Intro() {
  const { step: active, selectStep: setActive } = useHeroCycle(steps.length);
  const s = steps[active];
  if (!s) return null;
  return (
    <section className="page-hero home-style-hero about-hero">
      <PageArt img={paintings.peaks} />
      <HeroRipples />
      <div className="page-hero-body about-hero-body relative mx-auto w-[var(--site-w)] max-w-full pb-6 text-on-dark sm:pb-8 lg:pb-10">
        <div className="grid items-end gap-12 lg:grid-cols-[1.25fr_1fr]">
          <div className="text-center lg:text-left">
            <span className="chip-dark rise"><Compass className="h-3.5 w-3.5" />Our process</span>
            <h1 className="mt-6 font-display text-[clamp(2rem,4.2vw,3.5rem)] font-semibold leading-[1.05]" aria-live="polite">
              <span key={`a${active}`} className="rise block" style={{ animationDelay: "50ms" }}>{heroTitles[active]?.[0]}</span>
              <span key={`b${active}`} className="rise block text-on-dark/70" style={{ animationDelay: "180ms" }}>{heroTitles[active]?.[1]}</span>
            </h1>
            <p key={`p${active}`} className="rise mx-auto mt-5 max-w-xl text-[clamp(1rem,1.6vw,1.25rem)] text-on-dark/75 lg:mx-0" style={{ animationDelay: "320ms" }}>{s.d}</p>
            <div className="rise mt-9 flex flex-wrap items-center justify-center gap-5 lg:justify-start" style={{ animationDelay: "450ms" }}>
              <ChatLink label="Book a free call" className="btn-dark" onMouseMove={magnet} onMouseLeave={unmagnet}>Book a free call<ArrowRight className="btn-arrow h-4 w-4" /></ChatLink>
              <span className="text-sm text-on-dark/70">You get a fixed price, a demo every week, and you own the code.</span>
            </div>
          </div>
          <div className="about-ai-panel hww-panel rise text-left" style={{ animationDelay: "520ms" }}>
            <div className="flex items-center justify-between gap-4">
              <p className="about-ai-label">Step {active + 1} of {steps.length}</p>
              <span className="hww-time">{s.time}</span>
            </div>
            <div key={`s${active}`} className="rise mt-5" style={{ animationDelay: "60ms" }}>
              <div className="flex items-center gap-4">
                <span className="hww-num">{String(active + 1).padStart(2, "0")}</span>
                <h2 className="font-display text-[clamp(1.6rem,2.6vw,2.1rem)] font-semibold leading-tight">{s.t}</h2>
              </div>
              <p className="about-ai-label mt-6">What you get</p>
              <ul className="mt-3 space-y-3">
                {s.gets.map((g) => (
                  <li key={g} className="flex items-center gap-3.5"><span className="about-ai-icon"><Check className="h-4 w-4" /></span><span className="font-medium">{g}</span></li>
                ))}
              </ul>
            </div>
          </div>
        </div>
        <div className="about-steps rise mt-10 grid max-w-full grid-cols-2 gap-6 md:mt-16 md:grid-cols-4" style={{ animationDelay: "600ms" }}>
          {steps.map((x, i) => (
            <button key={x.t} type="button" className="step text-[0.9rem]" data-active={active === i} onClick={() => setActive(i)}>
              <span className="mr-1.5 opacity-60">{i + 1}.</span><Bold t={x.t} />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- 2. Step by step — stacked premium cards with scroll snap (same look as home products) ---------------- */
const stepTones = [0, 1, 2, 3];
function Detail() {
  const stackRef = useCardStack();
  return (
    <section id="steps" className="panel sec-day">
      <div className="relative mx-auto w-[var(--site-w)] max-w-full py-[clamp(6rem,11vw,10rem)]">
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="reveal display-title">Step by step</h2>
          <p className="reveal lede mx-auto mt-6 max-w-xl">Here's what happens in each of the four steps, and what you walk away with.</p>
        </div>
        <div ref={stackRef} className="prod-stack mt-[clamp(3rem,6vw,5rem)]">
          {steps.map((s, i) => (
            <Fragment key={s.t}>{i > 0 && <div className="prod-veil" aria-hidden="true" style={{ "--i": i } as CSSProperties} />}<article className="prod-card" data-tone={stepTones[i]} style={{ "--i": i } as CSSProperties}>
              <div className="prod-card-copy">
                <div className="flex items-start justify-between gap-4">
                  <span className="prod-card-num" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                  <span className="prod-card-kicker step-time"><span className="prod-card-dot" />{s.time}</span>
                </div>
                <h3 className="prod-card-title">{s.t}</h3>
                <p className="prod-card-lead">{s.d}</p>
                <div className="prod-card-foot">
                  <div className="grid w-full gap-6 sm:grid-cols-2">
                    <div><p className="detail-label">What we do</p><ul className="detail-list">{s.does.map((x) => <li key={x}>{x}</li>)}</ul></div>
                    <div><p className="detail-label">What you get</p><ul className="detail-list" data-check="true">{s.gets.map((x) => <li key={x}><Check className="h-4 w-4" />{x}</li>)}</ul></div>
                  </div>
                </div>
              </div>
              <div className="prod-card-media">
                <img src={s.img.src} alt={s.img.alt} width={1600} height={1200} loading="lazy" />
                <span className="prod-card-count" aria-hidden="true">{i + 1} / {steps.length}</span>
              </div>
            </article></Fragment>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- 5. Working together — one dark, one lilac card ---------------- */
function Together() {
  return (
    <section className="mx-auto w-[var(--site-w)] max-w-full pt-[clamp(6rem,10vw,9rem)] pb-[clamp(5rem,9vw,8rem)]">
      <div className="mx-auto max-w-2xl text-center">
        <h2 className="reveal display-title">Working together</h2>
      </div>
      <div className="mt-16 grid gap-5 md:grid-cols-2">
        {[{ k: "What you can expect from us", l: expect, tone: "night" }, { k: "What we need from you", l: need, tone: "lilac" }].map((c, i) => (
          <article key={c.k} className="reveal deal-card" data-tone={c.tone} style={{ transitionDelay: `${i * 120}ms` }}>
            <span className="deal-num">{String(i + 1).padStart(2, "0")}</span>
            <h3 className="mt-10 text-[clamp(1.6rem,2.6vw,2.2rem)] font-medium leading-tight tracking-tight">{c.k}</h3>
            <ul className="plan-list mt-8">{c.l.map((x) => <li key={x}>{x}<Check className="h-4 w-4 opacity-60" /></li>)}</ul>
          </article>
        ))}
      </div>
    </section>
  );
}

export function HowWeWorkSections() {
  return (
    <>
      <Intro />
      <Detail />
      <Together />
    </>
  );
}
