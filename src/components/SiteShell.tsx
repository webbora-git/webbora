import { Link, useRouterState } from "@tanstack/react-router";
import { ThemeToggle } from "@/lib/theme";
import { dashboardHint } from "@/dashboard/api/auth.functions";
import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { ArrowRight, ArrowUp, ChevronRight, Mail, X } from "lucide-react";
import { ContactDock } from "@/components/ContactDock";
import { trackView } from "@/dashboard/api/analytics.functions";
import { contact, contextMessage, inboxForPath, whatsappLink } from "@/lib/contact";
import { SiteButton, WhatsAppIcon, type SiteTo } from "@/components/site-ui";


const LogoMark = () => (
  <svg viewBox="0 0 32 32" aria-hidden="true" className="logo-mark h-8 w-8 shrink-0">
    <rect width="32" height="32" rx="9" className="fill-foreground" />
    <path d="M8 11l3.6 10L16 13.5 20.4 21 24 11" fill="none" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="stroke-card" />
  </svg>
);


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
  { h: "Services", l: ["Landing pages", "Websites", "Web apps", "Integrated business management systems", "Online shops", "Automation"].map(products) },
  { h: "Resources", l: [{ l: "Case studies", to: "/portfolio" }, { l: "Chat with us", to: "/contact", hash: "chat" }, { l: "Privacy", to: "/privacy" }, { l: "Terms", to: "/terms" }] },
];
function NavLink({ n, className, onClick, children }: { n: NavItem; className: string; onClick?: () => void; children: ReactNode }) {
  if (!n.to) return <a href="#" className={className}>{children}</a>;
  return <Link to={n.to} {...(n.hash ? { hash: n.hash } : {})} className={className} onClick={onClick}>{children}</Link>;
}
export const Bold = ({ t }: { t: string }) => (<span className="hover-bold" data-label={t}><span>{t}</span></span>);

export function SiteShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  // Counts each page view: no cookies, no personal data. Skipped when the visitor has asked not to be tracked.
  const firstView = useRef(true);
  useEffect(() => {
    if (typeof navigator !== "undefined" && (navigator.doNotTrack === "1" || (window as { doNotTrack?: string }).doNotTrack === "1")) return;
    const ref = firstView.current ? document.referrer : "";
    firstView.current = false;
    void trackView({ data: { path: pathname, ref } }).catch(() => undefined);
  }, [pathname]);
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [inDash, setInDash] = useState(false);
  useEffect(() => {
    // The marker cookie is set at sign-in. Without it nobody is signed in, so no request is made.
    if (typeof document === "undefined" || !/(?:^|; )studio_in=1/.test(document.cookie)) return;
    let live = true;
    dashboardHint().then((r) => { if (live) setInDash(r.signedIn); if (!r.signedIn) document.cookie = "studio_in=; Max-Age=0; path=/"; }).catch(() => undefined);
    return () => { live = false; };
  }, [pathname]);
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
            {inDash && <Link to="/dashboard" className="btn-light btn-compact nav-contact ml-2">Dashboard</Link>}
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
            {inDash && <Link to="/dashboard" className="btn-light btn-compact" onClick={() => setMenuOpen(false)}>Dashboard</Link>}
            <Link to="/contact" search={{ msg: contextMessage(pathname, "Contact us") }} className="btn-dark btn-compact" onClick={() => setMenuOpen(false)}>Contact us</Link>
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
              <Link to="/contact" search={{ msg: contextMessage(pathname, "Start a project") }} className="btn-dark mt-8" onMouseMove={magnet} onMouseLeave={unmagnet}>Start a project<ArrowRight className="btn-arrow h-4 w-4" /></Link>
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
              <a href={whatsappLink(contextMessage(pathname, "Start a project"))} target="_blank" rel="noopener noreferrer" aria-label="Chat on WhatsApp" className="social"><WhatsAppIcon className="h-4 w-4" /></a>
              <a href={`mailto:${contact.emails[inboxForPath(pathname)]}`} aria-label={`Email ${contact.emails[inboxForPath(pathname)]}`} className="social"><Mail className="h-4 w-4" /></a>
              {Object.entries(contact.socials).map(([k, url]) => (<a key={k} href={url} target="_blank" rel="noopener noreferrer" aria-label={k} className="social">{k.slice(0, 1).toUpperCase()}</a>))}
              <ThemeToggle className="ml-2" />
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
