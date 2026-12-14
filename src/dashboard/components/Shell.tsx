import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { BRAND } from "@/lib/brand";
import { useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import { Activity, BarChart3, Bell, CalendarClock, FileSignature, MessageSquare, Receipt, ChevronsLeft, ChevronsRight, ClipboardList, Download, Globe, KeyRound, LayoutDashboard, LogOut, Menu, Settings, ShieldCheck, Users, UsersRound, Wrench, X } from "lucide-react";
import { logout } from "../api/auth.functions";
import { ThemeToggle } from "@/lib/theme";
import { disablePush } from "../lib/push-client";
import { useBackClose } from "./overlay";
import { chatUnread } from "../api/messages.functions";
import { unreadCount } from "../api/renewals.functions";
import type { Me } from "../server/session";
import { snooze2fa } from "../api/auth.functions";
import { trackView } from "../api/analytics.functions";
import { installApp, isIos, registerStudioWorker, usePwa } from "../lib/pwa";
import { Btn, ReauthProvider } from "./ui";

const L = Link as unknown as ComponentType<Record<string, unknown>>;
type Icon = ComponentType<{ className?: string; strokeWidth?: number; "aria-hidden"?: boolean }>;
type Item = { to: string; label: string; icon: Icon; exact?: boolean; show: (c: Set<string>, role: string) => boolean };
type Group = { title: string; items: Item[] };

/** The menu is grouped the way Hodii's is: what you work on, the team, and the system. */
const GROUPS: Group[] = [
  { title: "Workspace", items: [
    { to: "/dashboard", label: "Overview", icon: LayoutDashboard, exact: true, show: () => true },
    { to: "/dashboard/clients", label: "Clients", icon: UsersRound, show: (c) => c.has("clients.view") },
    { to: "/dashboard/renewals", label: "Renewals", icon: CalendarClock, show: (c) => c.has("domains.view") || c.has("hosting.view") || c.has("reminders.view") },
    { to: "/dashboard/billing", label: "Billing", icon: Receipt, show: (c, r) => c.has("billing.view") || r === "client_owner" || r === "client_billing" },
    { to: "/dashboard/contracts", label: "Contracts", icon: FileSignature, show: (c, r) => c.has("contracts.view") || r === "client_owner" },
    { to: "/dashboard/files", label: "Files", icon: Download, show: (_c, r) => r.startsWith("client_") },
    { to: "/dashboard/maintenance", label: "Maintenance", icon: Wrench, show: (c, r) => c.has("maintenance.view") || r === "client_owner" || r === "client_billing" },
    { to: "/dashboard/messages", label: "Messages", icon: MessageSquare, show: (c, r) => c.has("messages.clients") || c.has("messages.route") || r === "client_owner" || r === "client_billing" || !r.startsWith("client_") },
    { to: "/dashboard/notifications", label: "Notifications", icon: Bell, show: () => true },
  ] },
  { title: "Team", items: [
    { to: "/dashboard/members", label: "Members", icon: Users, show: (c) => c.has("team.view") },
    { to: "/dashboard/roles", label: "Roles", icon: KeyRound, show: (c) => c.has("team.view") || c.has("roles.manage") },
  ] },
  { title: "System", items: [
    { to: "/dashboard/reports", label: "Reports", icon: BarChart3, show: (c) => c.has("billing.report") },
    { to: "/dashboard/analytics", label: "Analytics", icon: Activity, show: (c) => c.has("analytics.view") },
    { to: "/dashboard/audit", label: "Audit log", icon: ClipboardList, show: (c) => c.has("audit.view") },
    { to: "/dashboard/settings", label: "Settings", icon: Settings, show: (c) => c.has("settings.manage") },
    { to: "/dashboard/security", label: "Security", icon: ShieldCheck, show: () => true },
  ] },
];
const SECTION: Record<string, string> = { dashboard: "Overview", clients: "Clients", renewals: "Renewals", billing: "Billing", contracts: "Contracts", maintenance: "Maintenance", reports: "Reports", analytics: "Analytics", notifications: "Notifications", messages: "Messages", files: "Files", members: "Members", roles: "Roles", audit: "Audit log", settings: "Settings", security: "Security" };
const MOBILE = "(max-width: 899px)";

const Mark = ({ size = "h-9 w-9" }: { size?: string }) => (
  <svg viewBox="0 0 32 32" aria-hidden="true" className={`${size} shrink-0`}><rect width="32" height="32" rx="9" className="fill-foreground" /><path d="M8 11l3.6 10L16 13.5 20.4 21 24 11" fill="none" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="stroke-card" /></svg>
);

/**
 * The frame: a full-height menu on the left that never scrolls and collapses to icons, a floating bar on top, the page, and a
 * slim footer. On phones the menu hides, opens over the page, and a bottom bar holds Menu plus the first four pages.
 */
function TwoFaReminder({ required, onLater }: { required: boolean; onLater: () => void }) {
  const [busy, setBusy] = useState(false);
  return (
    <div role="region" aria-label="Two-factor reminder" className="mb-4 rounded-2xl bg-warn-bg p-4 text-sm text-warn-ink">
      <p className="font-semibold">Protect your account with two-factor sign-in</p>
      <p className="mt-1">{required ? "Your role should use it. " : ""}It takes about a minute with an authenticator app, and stops anyone else signing in even if they learn your password.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <L to="/dashboard/security" className="inline-flex h-10 items-center rounded-full bg-ink px-5 font-semibold text-cream">Set it up now</L>
        <button type="button" disabled={busy} className="inline-flex h-10 items-center rounded-full bg-paper/70 px-5 font-semibold" onClick={() => { setBusy(true); void snooze2fa().then(onLater).catch(() => setBusy(false)); }}>Remind me in 1 week</button>
      </div>
    </div>
  );
}

export function Shell({ me, children }: { me: Me; children: ReactNode }) {
  const [remind, setRemind] = useState(me.remind2fa);
  const path = useRouterState({ select: (s) => s.location.pathname }).replace(/\/$/, "") || "/";
  const nav = useNavigate();
  const caps = new Set<string>(me.caps);
  const groups = GROUPS.map((g) => ({ ...g, items: g.items.filter((i) => i.show(caps, me.role)) })).filter((g) => g.items.length);
  const [open, setOpen] = useState(true), [mobile, setMobile] = useState(false);
  const pwa = usePwa(), [help, setHelp] = useState(false), [unread, setUnread] = useState(0), [chat, setChat] = useState(0);
  useEffect(() => {
    const load = () => { unreadCount().then((r) => setUnread(r.unread)).catch(() => undefined); };
    load();
    const t = setInterval(load, 60_000);
    window.addEventListener("studio-notifications", load);
    const loadChat = () => { chatUnread().then((r) => setChat(r.count)).catch(() => undefined); };
    loadChat();
    const t2 = setInterval(loadChat, 30_000);
    window.addEventListener("studio-chat", loadChat);
    return () => { clearInterval(t); clearInterval(t2); window.removeEventListener("studio-notifications", load); window.removeEventListener("studio-chat", loadChat); };
  }, []);
  useEffect(() => {
    registerStudioWorker();
    const f = () => setHelp(true);
    window.addEventListener("studio-install-help", f);
    return () => window.removeEventListener("studio-install-help", f);
  }, []);
  useEffect(() => {
    const mq = window.matchMedia(MOBILE);
    const apply = () => { setMobile(mq.matches); if (mq.matches) setOpen(false); else { try { setOpen(localStorage.getItem("studio.side") !== "1"); } catch { setOpen(true); } } };
    apply(); mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);
  const toggle = () => setOpen((o) => { if (!mobile) { try { localStorage.setItem("studio.side", o ? "1" : "0"); } catch { /* private mode */ } } return !o; });
  const overlay = mobile && open, wide = open;
  const dismissMenu = useBackClose(overlay, () => setOpen(false));
  const dismissHelp = useBackClose(help, () => setHelp(false));
  const isOn = (i: Item) => (i.exact ? path === i.to : path.startsWith(i.to));
  useEffect(() => { void trackView({ data: { path, app: true } }).catch(() => undefined); }, [path]);
  const section = SECTION[path.split("/").filter(Boolean)[1] ?? "dashboard"] ?? "Overview";
  const signOut = async () => { await disablePush().catch(() => undefined); await logout(); await nav({ to: "/dashboard/login" }); };

  const bar = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!mobile) return;
    const root = document.documentElement, set = () => root.style.setProperty("--tab-h", `${bar.current?.offsetHeight ?? 58}px`);
    set(); return () => { root.style.removeProperty("--tab-h"); };
  }, [mobile]);

  const pages = groups.flatMap((g) => g.items).slice(0, 4);
  const barItems = pages.length > 1 ? [...pages.slice(1), pages[0]!] : pages;
  const barBtn = "flex flex-1 flex-col items-center justify-center gap-1 pb-1.5 pt-2 text-[0.7rem] font-medium transition-colors";

  const label = (it: Item) => (it.to === "/dashboard/messages" && me.role.startsWith("client_") ? "Support" : it.label);
  const row = (it: Item) => {
    const on = isOn(it);
    return (
      <L key={it.to} to={it.to} title={label(it)} aria-current={on ? "page" : undefined} onClick={(e: React.MouseEvent) => { if (mobile) { e.preventDefault(); dismissMenu(() => void nav({ to: it.to })); } }}
        className={`flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition ${wide ? "" : "justify-center px-0"} ${on ? "bg-ink text-cream" : "text-taupe hover:bg-ink/5 hover:text-ink"}`}>
        <span className="relative"><it.icon className="size-[19px] shrink-0" aria-hidden />{it.to === "/dashboard/messages" && chat > 0 && <span className="absolute -right-1.5 -top-1.5 size-2.5 rounded-full bg-alert" aria-hidden />}</span>{wide ? <span className="truncate">{label(it)}{it.to === "/dashboard/messages" && chat > 0 ? ` (${chat})` : ""}</span> : <span className="sr-only">{label(it)}</span>}
      </L>
    );
  };

  return (
    <ReauthProvider>
      <div className="dash-focus flex min-h-dvh w-full bg-surface font-sans text-ink">
        {overlay && <button type="button" aria-label="Close menu" className="fixed inset-0 z-[55] bg-scrim" onClick={() => dismissMenu()} />}
        <div className={`relative shrink-0 transition-[width] duration-300 ${mobile ? "w-0 overflow-hidden" : open ? "w-[16.5rem]" : "w-[4.5rem]"}`}>
          <aside aria-label="Dashboard menu" className={`${mobile && !open ? "hidden " : ""}flex flex-col border-r border-ink/10 bg-paper/95 backdrop-blur-xl transition-[width] duration-300 ${overlay ? "fixed inset-y-0 left-0 z-[60] w-[17rem] !bg-paper shadow-2xl" : "sticky top-0 h-dvh w-full"}`}>
            {wide ? (
              <div className="shrink-0 px-3 pb-1 pt-4">
                <Link to="/dashboard" onClick={(e) => { if (mobile) { e.preventDefault(); dismissMenu(() => void nav({ to: "/dashboard" })); } }} className="flex items-center gap-3 rounded-2xl bg-surface p-3" aria-label={`${BRAND} home`}>
                  <Mark />
                  <span className="min-w-0 leading-tight"><span className="block truncate text-sm font-bold">{me.name}</span><span className="block truncate text-xs text-taupe">{me.roleName}</span></span>
                </Link>
              </div>
            ) : (
              <div className="flex h-16 shrink-0 items-center justify-center border-b border-ink/10"><Link to="/dashboard" aria-label={`${BRAND} home`}><Mark /></Link></div>
            )}
            <nav aria-label="Dashboard" className="no-scrollbar min-h-0 flex-1 space-y-4 overflow-y-auto overflow-x-hidden px-2.5 pb-8 pt-3 [mask-image:linear-gradient(to_bottom,var(--mask-on)_calc(100%-1.75rem),transparent)]">
              {groups.map((g) => (
                <div key={g.title} className="space-y-1">
                  {wide && <p className="px-3 pb-1 text-[11px] font-bold uppercase tracking-wide text-taupe">{g.title}</p>}
                  {g.items.map(row)}
                </div>
              ))}
            </nav>
            <div className="shrink-0 space-y-1 p-2.5">
              {pwa.canInstall && <button type="button" onClick={() => void installApp()} title="Install app" className={`flex h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-semibold text-taupe transition hover:bg-ink/5 hover:text-ink ${wide ? "" : "justify-center px-0"}`}><Download className="size-[19px] shrink-0" aria-hidden />{wide ? <span>Install app</span> : <span className="sr-only">Install app</span>}</button>}
              <button type="button" onClick={() => void signOut()} title="Sign out" className={`flex h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-semibold text-taupe transition hover:bg-ink/5 hover:text-ink ${wide ? "" : "justify-center px-0"}`}><LogOut className="size-[19px] shrink-0" aria-hidden />{wide ? <span>Sign out</span> : <span className="sr-only">Sign out</span>}</button>
              {mobile && <button type="button" onClick={() => dismissMenu()} aria-label="Close menu" className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-ink/[0.08] px-5 text-sm font-bold transition hover:bg-ink/15"><X className="size-[19px]" aria-hidden />Close menu</button>}
              <button type="button" onClick={toggle} aria-expanded={open} aria-label={open ? "Collapse menu" : "Expand menu"} className={`${mobile ? "hidden " : ""}flex h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-semibold text-taupe transition hover:bg-ink/5 hover:text-ink ${wide ? "" : "justify-center px-0"}`}>
                {open ? <ChevronsLeft className="size-[19px] shrink-0" aria-hidden /> : <ChevronsRight className="size-[19px] shrink-0" aria-hidden />}{wide && <span>Collapse menu</span>}
              </button>
            </div>
          </aside>
        </div>
        <div className="flex min-w-0 flex-1 flex-col" style={mobile ? { paddingBottom: "var(--tab-h, 0px)" } : undefined}>
          <header className="dash-header sticky top-0 z-40 -mb-5 px-3 pb-7 pt-3 md:px-6 md:pt-4">
            <div aria-hidden className="dash-header-fade pointer-events-none absolute inset-x-0 top-0 -z-10 h-full" />
            <div className="glass-nav flex w-full items-center gap-3 rounded-full px-4 py-2 md:px-5">
              <div className="min-w-0 flex-1 leading-tight"><p className="truncate font-bold">Hello, {me.name.split(" ")[0]}</p><p className="truncate text-xs text-taupe">{section}</p></div>
              {!pwa.standalone && <a href="/" className="hidden h-10 items-center gap-2 rounded-full bg-ink/[0.06] px-4 text-sm font-semibold md:inline-flex"><Globe className="size-4" aria-hidden />Company site</a>}
              <ThemeToggle />
              <Link to="/dashboard/notifications" aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"} className="relative grid size-10 shrink-0 place-items-center rounded-full bg-ink/[0.06]"><Bell className="size-[18px]" aria-hidden />{unread > 0 && <span className="absolute -right-1 -top-1 grid min-w-[1.15rem] place-items-center rounded-full bg-alert px-1 text-[0.6rem] font-extrabold leading-[1.1rem] text-black">{unread > 99 ? "99+" : unread}</span>}</Link>
              <span className="hidden rounded-full bg-ink/[0.06] px-3 py-2 text-xs font-bold sm:inline">{me.roleName}</span>
            </div>
          </header>
          <main id="main" className="mx-auto w-full max-w-[96rem] flex-1 px-4 pb-6 pt-8 md:px-8">{remind && <TwoFaReminder required={me.needs2fa} onLater={() => setRemind(false)} />}{children}</main>
          <footer className="px-4 pb-6 text-center text-xs text-taupe md:px-8">© {new Date().getFullYear()} {BRAND}</footer>
        </div>
        {help && (
          <div className="fixed inset-0 z-[80] grid place-items-center bg-ink/40 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={`Install ${BRAND}`}>
            <div className="w-full max-w-sm space-y-4 rounded-2xl bg-paper p-6 shadow-2xl">
              <h2 className="text-lg font-bold">Install {BRAND}</h2>
              <p className="text-sm text-taupe">{isIos() ? "Tap the Share button in Safari, then choose Add to Home Screen." : "Open your browser menu and choose Install app or Add to Home screen."} The app opens straight into the dashboard.</p>
              <div className="flex justify-end"><Btn onClick={() => dismissHelp()}>Got it</Btn></div>
            </div>
          </div>
        )}
        {mobile && (
          <nav ref={bar} aria-label="Quick links" className="fixed inset-x-0 bottom-0 z-[45] flex items-center justify-around border-t border-ink/10 bg-surface px-1 pb-[env(safe-area-inset-bottom)]">
            <button type="button" onClick={() => setOpen(true)} aria-expanded={open} aria-label="Open menu" className={`${barBtn} ${open ? "text-ink" : "text-taupe"}`}><Menu className="size-[22px]" strokeWidth={1.8} aria-hidden />Menu</button>
            {barItems.map((it) => { const on = isOn(it); return <L key={it.to} to={it.to} aria-current={on ? "page" : undefined} className={`${barBtn} ${on ? "text-ink" : "text-taupe hover:text-ink"}`}><it.icon className="size-[22px]" strokeWidth={on ? 2.2 : 1.8} aria-hidden /><span className="max-w-full truncate px-1">{label(it)}</span></L>; })}
          </nav>
        )}
      </div>
    </ReauthProvider>
  );
}
