import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowRight } from "lucide-react";
import { SiteShell, Bold, magnet, unmagnet, trackGlow } from "@/components/SiteShell";
import { HomeSections } from "@/components/HomeSections";
import { paintings } from "@/lib/site-images";
import { useHeroCycle } from "@/lib/hero-cycle";
import { ChatLink, SiteButton } from "@/components/site-ui";

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Webbora | Websites, web apps and business systems" },
      { name: "description", content: "Webbora builds websites, web apps and integrated business management systems for businesses in Kenya. Fixed prices, a demo every week, and you own the code." },
      { property: "og:title", content: "Webbora | Websites, web apps and business systems" },
      { property: "og:description", content: "Websites, web apps and integrated business management systems for Kenyan businesses. Fixed prices and weekly demos." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "/" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "/" }],
  }),
  component: Index,
});

const steps = ["Discover", "Design", "Build", "Scale"];
// One picture per step, cross-fading with the headline.
const slides = [paintings.valley, paintings.pines, paintings.studio, paintings.peaks];
const titles: [string, string][] = [
  ["Software", "Development Company"],
  ["Thoughtful", "Product Design"],
  ["Web Apps &", "Integrated Business Management Systems"],
  ["Built to", "Grow With You"],
];

function Index() {
  const { step, isWelcome, selectStep, duration } = useHeroCycle(steps.length, true);
  const title = isWelcome ? ["Welcome to", "Webbora"] : titles[step];
  const ribsRef = useRef<HTMLDivElement>(null);
  const pointer = useRef<number | null>(null);
  useEffect(() => {
    // Ripple: a soft band of light travels left to right across the glass ribs; it follows the cursor when present.
    let raf = 0, fx = 0, start = performance.now();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const loop = (now: number) => {
      const el = ribsRef.current;
      if (el) {
        const t = ((now - start) / 6000) % 2; const sweep = (t < 1 ? t : 2 - t) * 1.4 - 0.2;
        const target = pointer.current ?? sweep;
        fx += (target - fx) * 0.08;
        const kids = el.children;
        for (let i = 0; i < kids.length; i++) {
          const k = kids[i] as HTMLElement;
          if (k.offsetParent === null) continue;
          const pos = (k.offsetLeft + k.offsetWidth / 2) / el.offsetWidth;
          const near = Math.exp(-Math.pow((pos - fx) / 0.16, 2));
          k.style.setProperty("--g", reduce ? "0" : near.toFixed(3));
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <SiteShell>
      <section
        className="relative home-hero" style={{ "--step-duration": `${duration}ms` } as CSSProperties}
        onMouseMove={(e) => { trackGlow(e); pointer.current = (e.clientX - e.currentTarget.getBoundingClientRect().left) / e.currentTarget.offsetWidth; }}
        onMouseLeave={() => { pointer.current = null; }}
      >
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[50rem] overflow-hidden">
          {slides.map((img, i) => (
            <img
              key={img.src}
              src={img.src}
              alt={img.alt}
              aria-hidden={step !== i}
              width={1920}
              height={1088}
              fetchPriority={i === 0 ? "high" : "low"}
              data-active={step === i}
              className="hero-photo hero-paint hero-slide absolute inset-0 h-full w-full"
            />
          ))}
          <div className="hero-shade absolute inset-0" />
          <div className="grain absolute inset-0" />
          <div className="hero-fade absolute inset-x-0 bottom-0 h-40" />
        </div>
        <div ref={ribsRef} className="ribs pointer-events-none absolute inset-x-0 top-0 h-[45rem]">
          {Array.from({ length: 24 }).map((_, i) => {
            const d = Math.abs((i + 0.5) / 24 - 0.5) * 2; // 0 at centre, 1 at the screen edges
            const h = Math.round((100 - 52 * Math.pow(d, 1.5)) * 10) / 10;
            return (
              <span
                key={i}
                className="rib"
                style={{ "--h": `${h}%`, animationDelay: `${Math.round(d * 12) * 45}ms` } as CSSProperties}
              />
            );
          })}
        </div>
        <div className="ribs-glow pointer-events-none absolute inset-x-0 top-0 h-[50rem]" />

        <div className="relative mx-auto w-full max-w-[90rem] px-5 pb-[6rem] pt-[11rem] text-center text-on-dark sm:px-8 sm:pt-[13rem] lg:pt-[14.5rem]">
          <h1 className="font-display text-[clamp(2.5rem,5.6vw,4.75rem)] font-semibold leading-[1.05]" aria-live="polite">
            <span key={`a${step}${isWelcome}`} className="rise block" style={{ animationDelay: "50ms" }}>{title?.[0]}</span>
            <span key={`b${step}${isWelcome}`} className="rise block" style={{ animationDelay: "180ms" }}>{title?.[1]}</span>
          </h1>
          <p className="rise mt-5 text-[clamp(1rem,1.6vw,1.375rem)] font-normal text-on-dark/75" style={{ animationDelay: "500ms" }}>Specialized in web applications and integrated business management systems.</p>
          <div className="rise mt-10" style={{ animationDelay: "650ms" }}>
            <ChatLink label="Get started" className="btn-dark" onMouseMove={magnet} onMouseLeave={unmagnet}>
              Contact us
              <ArrowRight className="btn-arrow h-4 w-4" />
            </ChatLink>
          </div>
          <div className="rise mx-auto mt-24 grid w-[var(--site-w)] max-w-full grid-cols-2 gap-x-6 gap-y-6 sm:mt-28 md:grid-cols-4" style={{ animationDelay: "800ms" }}>
            {steps.map((t, i) => (
              <SiteButton key={t} type="button" className="step text-[0.9rem]" data-active={step === i} onClick={() => selectStep(i)}>
                <span className="mr-1.5 opacity-60">{i + 1}.</span><Bold t={t} />
              </SiteButton>
            ))}
          </div>
        </div>
      </section>

      <HomeSections />
    </SiteShell>
  );
}
