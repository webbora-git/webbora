import { useEffect } from "react";
import { useRouterState } from "@tanstack/react-router";
import { Analytics as VercelAnalytics } from "@vercel/analytics/react";

declare global {
  interface Window {
    dataLayer: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

const GA_ID = ((import.meta.env['VITE_GA_MEASUREMENT_ID'] as string | undefined) || (import.meta.env['VITE_LOVABLE_CONNECTOR_GOOGLE_ANALYTICS_API_KEY'] as string | undefined))?.trim() || undefined;

/** Google Analytics (page views on every route change) plus Vercel Analytics. */
export function SiteAnalytics() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    if (!GA_ID || window.gtag) return;
    const script = document.createElement("script");
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
    document.head.appendChild(script);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag() {
      // eslint-disable-next-line prefer-rest-params -- gtag.js needs the Arguments object
      window.dataLayer.push(arguments);
    };
    window.gtag("set", "developer_id.dZjgwMW", true);
    window.gtag("js", new Date());
    window.gtag("config", GA_ID, { send_page_view: false });
  }, []);

  useEffect(() => {
    if (GA_ID && window.gtag) window.gtag("event", "page_view", { page_path: pathname });
  }, [pathname]);

  return <VercelAnalytics />;
}
