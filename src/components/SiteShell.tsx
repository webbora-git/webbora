import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { ArrowRight, ArrowUp, ChevronRight, X } from "lucide-react";
import { ContactDock } from "@/components/ContactDock";
import { contact, inboxForPath } from "@/lib/contact";
import { SiteButton, type SiteTo } from "@/components/site-ui";

const XIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 fill-current"><path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z" /></svg>
);
const DiscordIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className="h-[1.2rem] w-[1.2rem] fill-current"><path d="M20.317 4.37a19.79 19.79 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.865-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.74 19.74 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.1 14.1 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.1 13.1 0 0 1-1.872-.892.077.077 0 0 1-.008-.128c.126-.094.252-.192.372-.291a.074.074 0 0 1 .078-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.3 12.3 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.84 19.84 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03ZM8.02 15.331c-1.182 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418Zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418Z" /></svg>
);
const TelegramIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className="h-[1.125rem] w-[1.125rem] fill-current"><path d="M9.78 18.65l.28-4.23 7.68-6.92c.34-.31-.07-.46-.52-.19L7.74 13.3 3.64 12c-.88-.25-.89-.86.2-1.3l15.97-6.16c.73-.33 1.43.18 1.15 1.3l-2.72 12.81c-.19.91-.74 1.13-1.5.71L12.6 16.3l-1.99 1.93c-.23.23-.42.42-.83.42z" /></svg>
);

const LogoMark = () => (
  <svg viewBox="0 0 32 32" aria-hidden="true" className="logo-mark h-8 w-8 shrink-0">
    <rect width="32" height="32" rx="9" className="fill-foreground" />
    <path d="M8 11l3.6 10L16 13.5 20.4 21 24 11" fill="none" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="stroke-card" />
  </svg>
);

const socials = [
  { label: "X", icon: <XIcon /> },
  { label: "Discord", icon: <DiscordIcon /> },
  { label: "Telegram", icon: <TelegramIcon /> },
];

export function trackGlow(e: MouseEvent<HTMLElement>) {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
}

export function magnet(e: MouseEvent<HTMLElement>) {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--tx", `${(e.clientX - r.left - r.width / 2) * 0.18}px`);
  e.currentTarget.style.setProperty("--ty", `${(e.clientY - r.top - r.height / 2) * 0.3}px`);
}
export function unmagnet(e: MouseEvent<HTMLElement>) {
  e.currentTarget.style.setProperty("--tx", "0px");
  e.currentTarget.style.setProperty("--ty", "0px");
}

type NavItem = { l: string; to?: SiteTo; hash?: string };
const navItems: NavItem[] = [
  { l: "Who we are", to: "/about" },
  { l: "What we build", to: "/", hash: "products" },
  { l: "How we work", to: "/how-we-work" },
  { l: "Portfolio", to: "/portfolio" },
  { l: "Pricing", to: "/", hash: "pricing" },
];
const products = (l: string): NavItem => ({ l, to: "/", hash: "products" });
const footCols: { h: string; l: NavItem[] }[] = [
  { h: "Company", l: [{ l: "Who we are", to: "/about" }, { l: "How we work", to: "/how-we-work" }, { l: "Portfolio", to: "/portfolio" }, { l: "Pricing", to: "/", hash: "pricing" }, { l: "Contact us", to: "/contact" }] },
  { h: "Services", l: ["Landing pages", "Websites", "Web apps", "Management systems", "Online shops", "Automation"].map(products) },
  { h: "Resources", l: [{ l: "Case studies", to: "/portfolio" }, { l: "Chat with us", to: "/contact", hash: "chat" }, { l: "Privacy", to: "/privacy" }, { l: "Terms", to: "/terms" }] },
];
function NavLink({ n, className, onClick, children }: { n: NavItem; className: string; onClick?: () => void; children: ReactNode }) {
  if (!n.to) return <a href="#" className={className}>{children}</a>;
  return <Link to={n.to} {...(n.hash ? { hash: n.hash } : {})} className={className} onClick={onClick}>{children}</Link>;
}
export const Bold = ({ t }: { t: string }) => (<span className="hover-bold" data-label={t}><span>{t}</span></span>);

export function SiteShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener("scroll", on, { passive: true });
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && e.target.classList.add("in")), { threshold: 0.15 });
    document.querySelectorAll(".reveal").forEach((el) => io.observe(el));
    return () => { window.removeEventListener("scroll", on); io.disconnect(); };
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const scrollY = window.scrollY;
    const bodyStyle = document.body.style;
    const previous = { position: bodyStyle.position, top: bodyStyle.top, width: bodyStyle.width, overflow: bodyStyle.overflow };
    const htmlOverflow = document.documentElement.style.overflow;
    bodyStyle.position = "fixed";
    bodyStyle.top = `-${scrollY}px`;
    bodyStyle.width = "100%";
    bodyStyle.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    const onOutside = (e: PointerEvent) => {
      if (e.target instanceof Node && !menuRef.current?.contains(e.target)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    const onResize = () => window.innerWidth >= 1024 && setMenuOpen(false);
    document.addEventListener("pointerdown", onOutside);
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("pointerdown", onOutside);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
      Object.assign(bodyStyle, previous);
      document.documentElement.style.overflow = htmlOverflow;
      window.scrollTo({ top: scrollY, behavior: "instant" });
    };
  }, [menuOpen]);

  return (
    <div className="site-shell min-h-screen overflow-x-clip bg-surface text-foreground">
      <div aria-hidden="true" className={`nav-blur-zone ${scrolled || menuOpen ? "is-scrolled" : ""}`} />
      <div ref={menuRef} className="pointer-events-none fixed inset-x-0 top-4 z-50 mx-auto w-[var(--site-w)] sm:top-6 lg:top-9">
        <header className={`pointer-events-auto glass-nav fade-down grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 rounded-full py-2.5 pl-5 pr-2.5 lg:grid-cols-[1fr_auto_1fr] lg:pl-6 lg:pr-3 ${scrolled || menuOpen ? "is-scrolled" : ""}`}>
          <Link to="/" className="logo flex min-w-0 items-center gap-2.5 text-foreground" aria-label="Webbora home">
            <LogoMark />
            <span className="truncate font-display text-[1.2rem] font-semibold leading-none">Webbora</span>
          </Link>
          <nav className="hidden gap-7 text-[0.875rem] font-medium text-foreground/80 lg:flex">
            {navItems.map((n) => (<NavLink key={n.l} n={n} className="nav-link"><Bold t={n.l} /></NavLink>))}
          </nav>
          <div className="flex items-center justify-end gap-1">
            <Link to="/contact" className="btn-dark btn-compact nav-contact ml-2" onMouseMove={magnet} onMouseLeave={unmagnet}>Contact us<ArrowRight className="btn-arrow h-4 w-4" /></Link>
            <SiteButton
              type="button"
              className="menu-btn lg:hidden"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              onClick={() => setMenuOpen((o) => !o)}
            >
              {menuOpen ? <X className="h-5 w-5" /> : <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M3 5h18M8 12h13M13 19h8" /></svg>}
            </SiteButton>
          </div>
        </header>

        <div id="mobile-menu" data-open={menuOpen} className="menu-panel mt-3 rounded-[1.75rem] p-3 lg:hidden">
          <nav className="flex flex-col">
            {navItems.map((n) => (
              <NavLink key={n.l} n={n} className="menu-link" onClick={() => setMenuOpen(false)}>
                {n.l}
                <ChevronRight className="h-4 w-4" />
              </NavLink>
            ))}
          </nav>
          <div className="mt-2 flex items-center justify-end gap-3 border-t border-foreground/10 px-1 pt-3">
            <Link to="/contact" className="btn-dark btn-compact" onClick={() => setMenuOpen(false)}>Contact us</Link>
          </div>
        </div>
      </div>

      {children}

      <footer className="mx-auto w-[var(--site-w)] max-w-full pb-6">
        <div className="footer-card relative overflow-hidden rounded-[2rem] px-6 pt-12 sm:px-10 lg:px-14 lg:pt-16">
          <div className="footer-ribs pointer-events-none absolute inset-0" />
          <div className="relative grid gap-12 lg:grid-cols-[1.2fr_2fr]">
            <div>
              <span className="chip-dark"><span className="status-dot" />Taking new projects</span>
              <h2 className="mt-6 font-display text-[clamp(1.9rem,3.6vw,3rem)] font-semibold leading-tight">Got an idea?<br />Let's build it.</h2>
              <p className="footer-muted mt-4 max-w-sm">Tell us what you have in mind. We reply within minutes, and never later than 24 hours.</p>
              <p className="footer-muted mt-3 text-[0.9rem]">Or email <a href={`mailto:${contact.emails[inboxForPath(pathname)]}`} className="foot-link inline"><Bold t={contact.emails[inboxForPath(pathname)]} /></a>{inboxForPath(pathname) === "business" && <> · clients: <a href={`mailto:${contact.emails.support}`} className="foot-link inline"><Bold t={contact.emails.support} /></a></>}</p>
              <Link to="/contact" className="btn-dark mt-8" onMouseMove={magnet} onMouseLeave={unmagnet}>Start a project<ArrowRight className="btn-arrow h-4 w-4" /></Link>
            </div>
            <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
              {footCols.map((c) => (
                <div key={c.h} className="footer-panel rounded-2xl p-5">
                  <h3 className="footer-muted text-[0.8rem] font-medium uppercase">{c.h}</h3>
                  <ul className="mt-4 space-y-1.5 text-[0.95rem]">
                    {c.l.map((l) => (<li key={l.l}><NavLink n={l} className="foot-link"><Bold t={l.l} /></NavLink></li>))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
          <div className="relative mt-14 flex flex-wrap items-center justify-between gap-4 text-[0.85rem]">
            <span className="footer-muted">© {new Date().getFullYear()} Webbora. All rights reserved.</span>
            <div className="flex items-center gap-1">
              {socials.map((s) => (<a key={s.label} href="#" aria-label={s.label} className="social">{s.icon}</a>))}
              <button type="button" className="foot-link ml-3 items-center gap-1.5" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
                <Bold t="Back to top" /><ArrowUp className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div aria-hidden="true" className="footer-word relative mt-6 select-none whitespace-nowrap text-center font-display">Webbora</div>
        </div>
      </footer>
      <ContactDock />
    </div>
  );
}
