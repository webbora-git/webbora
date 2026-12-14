import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { BRAND } from "@/lib/brand";
import { sessionInfo } from "@/dashboard/api/auth.functions";
import { Shell } from "@/dashboard/components/Shell";

export const Route = createFileRoute("/dashboard")({
  staticData: { sitemap: "exclude-subtree" },
  // Only the dashboard is an installable app: the manifest and icons are linked here, never on the company site.
  head: () => ({
    meta: [
      { title: BRAND }, { name: "robots", content: "noindex, nofollow" }, { name: "theme-color", content: "oklch(0.955 0.007 80)", media: "(prefers-color-scheme: light)" }, { name: "theme-color", content: "oklch(0.175 0.006 70)", media: "(prefers-color-scheme: dark)" }, { name: "color-scheme", content: "light dark" },
      { name: "apple-mobile-web-app-capable", content: "yes" }, { name: "mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-title", content: BRAND }, { name: "apple-mobile-web-app-status-bar-style", content: "default" },
    ],
    links: [
      { rel: "manifest", href: "/dashboard.webmanifest", type: "application/manifest+json" },
      { rel: "apple-touch-icon", href: "/dashboard-icons/apple-touch-icon.png" },
      { rel: "icon", type: "image/png", href: "/dashboard-icons/icon-192.png" },
    ],
  }),
  beforeLoad: async ({ location }) => {
    const info = await sessionInfo();
    const path = location.pathname.replace(/\/$/, "");
    const onLogin = path === "/dashboard/login";
    if (!info.me) { if (!onLogin) throw redirect({ to: "/dashboard/login", search: { redirect: location.pathname.startsWith("/dashboard/") && !onLogin ? location.pathname : undefined } }); return { me: null, needsSetup: info.needsSetup }; }
    if (onLogin) throw redirect({ to: "/dashboard" });
    if (info.me.mustChangePassword && path !== "/dashboard/security") throw redirect({ to: "/dashboard/security" });
    return { me: info.me, needsSetup: false };
  },
  errorComponent: ({ error }) => (
    <div className="mx-auto max-w-md p-8 text-center">
      <h1 className="text-lg font-bold">The dashboard could not start</h1>
      <p className="mt-2 text-sm text-taupe">{error instanceof Error && error.message ? error.message : "Something went wrong."}</p>
      <p className="mt-4 text-sm"><a className="underline" href="/health">Check the connection</a> · <a className="underline" href="/">Go home</a></p>
    </div>
  ),
  component: DashboardLayout,
});

function DashboardLayout() {
  const { me } = Route.useRouteContext();
  if (!me) return <Outlet />;
  return <Shell me={me}><Outlet /></Shell>;
}
