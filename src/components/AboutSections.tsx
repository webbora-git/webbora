import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Sparkles, Zap, ShieldCheck } from "lucide-react";
import { paintings, people } from "@/lib/site-images";
import { ChatLink, PageArt, SplitBtn } from "@/components/site-ui";
import { HeroRipples } from "@/components/HeroRipples";
import { Bold, magnet, unmagnet } from "@/components/SiteShell";
import { useHeroCycle } from "@/lib/hero-cycle";
import { experienceYears } from "@/lib/site-facts";

const steps = ["Who we are", "Our team", "AI-assisted", "Why Webbora"];
const titles: [string, string][] = [
  ["Hi, we're", "Webbora."],
  ["We are a team of", "more than 200 engineers."],
  ["Human engineers,", "AI-assisted speed."],
  ["Fast, scalable", "and fair."],
];
const lines = [
  "We're a software company that works fully online. We build websites, web apps and the systems businesses use to run day to day.",
  "Our engineers are young, but they've been doing this for a while. They work together from wherever they are.",
  "We use AI tools for the repetitive parts, so projects finish faster. A person still reads and tests everything before it goes live.",
  "You get an update every week, and you know the price before we start. Nothing changes halfway through.",
];

function Hero() {
  const { step, selectStep: setStep } = useHeroCycle(steps.length);
  return (
    <section className="page-hero home-style-hero about-hero">
      <PageArt img={paintings.studio} />
      <HeroRipples />
      <div className="page-hero-body about-hero-body relative mx-auto w-[var(--site-w)] max-w-full pb-6 text-on-dark sm:pb-8 lg:pb-10">
        <div className="grid items-end gap-12 lg:grid-cols-[1.25fr_1fr]">
          <div className="text-left">
            <span className="chip-dark rise"><Sparkles className="h-3.5 w-3.5" />About Webbora</span>
            <h1 className="mt-6 font-display text-[clamp(2.5rem,5.6vw,4.75rem)] font-semibold leading-[1.05]" aria-live="polite">
              <span key={`a${step}`} className="rise block" style={{ animationDelay: "50ms" }}>{titles[step]?.[0]}</span>
              <span key={`b${step}`} className="rise block" style={{ animationDelay: "180ms" }}>{step === 0 ? <span className="text-cocoa-hero">{titles[step]?.[1]}</span> : titles[step]?.[1]}</span>
            </h1>
            <p key={`p${step}`} className="rise mt-5 max-w-xl text-[clamp(1rem,1.6vw,1.25rem)] text-on-dark/75" style={{ animationDelay: "320ms" }}>{lines[step]}</p>
            <div className="rise mt-9" style={{ animationDelay: "450ms" }}>
              <ChatLink label="Start a project" className="btn-dark" onMouseMove={magnet} onMouseLeave={unmagnet}>Start a project<ArrowRight className="btn-arrow h-4 w-4" /></ChatLink>
            </div>
          </div>
          <div className="about-ai-panel rise text-left" style={{ animationDelay: "520ms" }}>
            <p className="about-ai-label">How we build</p>
            <ul className="mt-5 space-y-5">
              {[
                { I: Zap, t: "AI helps with the routine work", d: "Our engineers use AI tools for the repetitive parts of coding, so they get through them faster." },
                { I: ShieldCheck, t: "Every line gets checked", d: "Nothing goes live until one of our engineers has read it and tested it." },
                { I: Sparkles, t: "Same team, start to finish", d: "The people you speak to on the first call are the ones who build your project and look after it once it's live." },
              ].map(({ I, t, d }) => (
                <li key={t} className="flex gap-3.5">
                  <span className="about-ai-icon"><I className="h-4 w-4" /></span>
                  <span><span className="block font-semibold">{t}</span><span className="block text-sm text-on-dark/70">{d}</span></span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="about-steps rise mt-10 grid max-w-full grid-cols-2 gap-6 md:mt-16 md:grid-cols-4" style={{ animationDelay: "600ms" }}>
          {steps.map((t, i) => (
            <button key={t} type="button" className="step text-[0.9rem]" data-active={step === i} onClick={() => setStep(i)}>
              <span className="mr-1.5 opacity-60">{i + 1}.</span><Bold t={t} />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

function Story() {
  const facts = [{ n: "200+", l: "Software engineers" }, { n: "120+", l: "Projects delivered" }, { n: "100%", l: "Online" }];
  return (
    <section className="mx-auto w-[var(--site-w)] max-w-full pt-[clamp(4rem,8vw,7rem)] pb-[clamp(6rem,11vw,10rem)]">
      <div className="mx-auto max-w-4xl text-center">
        <h2 className="reveal display-title text-cocoa">About us</h2>
        <p className="reveal lede mx-auto mt-8 max-w-2xl">Webbora is a software company that works fully online. We build websites, web apps, integrated business management systems and AI tools for businesses that need software they can depend on. We started as a few engineers doing projects for local businesses in Kenya, and in {experienceYears} years we've grown to more than 200 people.</p>
        <p className="reveal lede mx-auto mt-6 max-w-2xl">Our engineers work from wherever they are. Every project gets its own team, and that team stays on it. Your project doesn't wait in a queue behind someone else's, and the people who start it are the ones who finish it.</p>
        <div className="reveal story-stats mt-16">
          {facts.map((f, i) => (
            <div key={f.l}><p className={`story-float-num ${i === 0 ? "text-cocoa" : ""}`}>{f.n}</p><p className="story-float-label">{f.l}</p></div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Founder() {
  // Same markup and classes as a single product card on the home page, so it looks identical.
  return (
    <section className="mx-auto w-[var(--site-w)] max-w-full pb-[clamp(7rem,12vw,11rem)]">
      <article className="reveal founder-card" data-tone="cocoa">
        <div className="prod-card-copy">
          <div className="flex items-start justify-between gap-4">
            <span className="prod-card-num" aria-hidden="true">AM</span>
            <span className="prod-card-kicker"><span className="prod-card-dot" />Founder &amp; CEO</span>
          </div>
          <h2 className="prod-card-title">Alexander Mbelenzi</h2>
          <p className="prod-card-lead">Alexander is an AI native software developer and he leads every team at Webbora, as well as client coordination and management. <span className="day-muted">He started building websites for local businesses while he was still in school, and he still reads the code and approves the design of every project before it goes live.</span></p>
          <div className="prod-card-foot">
            <p className="prod-card-meta"><span>Leads</span>Every Webbora team</p>
            <SplitBtn>Start a project</SplitBtn>
          </div>
        </div>
        <div className="prod-card-media">
          <img src={people.founder.src} alt={people.founder.alt} width={1024} height={1024} loading="lazy" />
          <div className="prod-card-tags">{["AI native software developer", "Team lead", "Client coordination"].map((t) => <span key={t} className="prod-tag">{t}</span>)}</div>
          <span className="prod-card-count" aria-hidden="true">Founder</span>
        </div>
      </article>
    </section>
  );
}

export function AboutSections() {
  return (<><Hero /><Story /><Founder /></>);
}
