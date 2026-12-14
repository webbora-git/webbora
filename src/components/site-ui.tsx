import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ComponentProps, type ReactNode } from "react";
import { Link, useLocation } from "@tanstack/react-router";
import { contextMessage } from "@/lib/contact";
import { ArrowRight, ChevronRight } from "lucide-react";
import { HeroRipples } from "@/components/HeroRipples";
import type { SiteImage } from "@/lib/site-images";

/** Shared building blocks for every page section. */
export function useAutoplay(count: number, ms: number) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused) return;
    const t = setTimeout(() => setI((x) => (x + 1) % count), ms);
    return () => clearTimeout(t);
  }, [i, paused, count, ms]);
  return { i, setI, paused, setPaused, next: () => setI((i + 1) % count), prev: () => setI((i + count - 1) % count) };
}

/** Words slide up from a mask, staggered. The space sits outside the mask so it never collapses. */
export function Words({ text, delay = 0, step = 45 }: { text: string; delay?: number; step?: number }) {
  return (
    <>
      {text.split(" ").map((w, i) => (
        <span key={i}>
          <span className="word-mask"><span className="word" style={{ animationDelay: `${delay + i * step}ms` }}>{w}</span></span>{" "}
        </span>
      ))}
    </>
  );
}

export type SiteTo = "/" | "/about" | "/how-we-work" | "/portfolio" | "/contact" | "/privacy" | "/terms";

export function SiteButton({ type = "button", ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type={type} {...props} />;
}

/** Label + square chevron. Every call-to-action goes to the contact page unless told otherwise. */
export function SplitBtn({ children, tone = "dark", to = "/contact", hash, about }: { children: ReactNode; tone?: "dark" | "light"; to?: SiteTo; hash?: string; about?: string }) {
  const { pathname } = useLocation();
  const label = typeof children === "string" ? children : "";
  // Buttons that lead to the chat carry a ready-made first message based on the page the visitor is on and what the button says.
  const search = to === "/contact" ? { msg: contextMessage(pathname, label, about) } : undefined;
  return (
    <Link to={to} {...(search ? { search } : {})} {...(hash ? { hash } : {})} className="btn-split" data-tone={tone}>
      <span>{children}</span>
      <span className="btn-split-box"><ChevronRight className="h-4 w-4" /></span>
    </Link>
  );
}

/** A link to the chat that carries the first message for the page the visitor is on. */
export function ChatLink({ label, about, className, children, ...rest }: { label: string; about?: string; className?: string; children: ReactNode } & Omit<ComponentProps<"a">, "href" | "children" | "className">) {
  const { pathname } = useLocation();
  return <Link to="/contact" search={{ msg: contextMessage(pathname, label, about) }} className={className} {...(rest as object)}>{children}</Link>;
}

export function Badge({ children, tone = "light" }: { children: ReactNode; tone?: "light" | "night" | "glass" }) {
  return <span className="badge" data-tone={tone}>{children}</span>;
}

/** Painted picture at the top of a page: same height and text start line as the home hero. */
export function PageArt({ img, shade = "hero-shade absolute inset-0" }: { img: SiteImage; shade?: string }) {
  return (
    <div className="page-art">
      <img src={img.src} alt={img.alt} width={1920} height={1088} fetchPriority="high" className="hero-photo hero-paint absolute inset-0 h-full w-full" />
      <div className={shade} />
      <div className="grain absolute inset-0" />
      <div className="hero-fade absolute inset-x-0 bottom-0 h-40" />
    </div>
  );
}

/** Unframed copy over the home page's photographic glass treatment. */
export function PageHero({ img, title, description, cta, children }: { img: SiteImage; title: ReactNode; description: ReactNode; cta?: string; children?: ReactNode }) {
  return (
    <section className="page-hero home-style-hero">
      <PageArt img={img} />
      <HeroRipples />
      <div className="page-hero-body relative mx-auto w-[var(--site-w)] max-w-full pb-16 text-center text-on-dark">
        <h1 className="hero-title rise mx-auto max-w-6xl">{title}</h1>
        <div className="hero-description rise mx-auto mt-5 max-w-3xl">{description}</div>
        {cta && <div className="rise mt-10"><ChatLink label={cta} className="btn-dark">{cta}<ArrowRight className="btn-arrow h-4 w-4" /></ChatLink></div>}
        {children}
      </div>
    </section>
  );
}

export const WhatsAppIcon = ({ className = "h-6 w-6" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className={`fill-current ${className}`}><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" /></svg>
);

/** Stacked cards taller than the screen stick higher so their bottom edge stays visible. */
export function fitStickyTop(card: HTMLElement, i: number) {
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
  const wide = window.innerWidth >= 1024;
  const base = (wide ? 6.5 + i * 1.25 : 5 + i) * rem;
  const stick = Math.min(base, window.innerHeight - card.offsetHeight - rem);
  const v = `${Math.round(stick)}px`;
  card.style.setProperty("--stick", v);
  const veil = card.previousElementSibling as HTMLElement | null;
  if (veil?.classList.contains("prod-veil")) veil.style.setProperty("--stick", v);
}

/** Sticky stacked `.prod-card`s: as the next card slides over, the one underneath eases back (smaller, dimmer). */
export function useCardStack<T extends HTMLElement = HTMLDivElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const cards = Array.from(ref.current?.querySelectorAll<HTMLElement>(":scope > .prod-card") ?? []);
      cards.forEach((card, i) => {
        fitStickyTop(card, i);
        const next = cards[i + 1];
        if (!next || getComputedStyle(card).position !== "sticky") { card.style.setProperty("--cover", "0"); return; }
        const a = card.getBoundingClientRect(), b = next.getBoundingClientRect();
        card.style.setProperty("--cover", Math.min(1, Math.max(0, (a.bottom - b.top) / a.height)).toFixed(3));
      });
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => { window.removeEventListener("scroll", on); window.removeEventListener("resize", on); cancelAnimationFrame(raf); };
  }, []);
  return ref;
}
