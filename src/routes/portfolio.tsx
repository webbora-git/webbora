import { createFileRoute } from "@tanstack/react-router";
import { SiteShell } from "@/components/SiteShell";
import { PortfolioSections } from "@/components/PortfolioSections";

export const Route = createFileRoute("/portfolio")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Portfolio | Webbora" },
      { name: "description", content: "News sites, online showrooms, property listings and business systems built by Webbora." },
      { property: "og:title", content: "Portfolio | Webbora" },
      { property: "og:description", content: "Websites, web apps and integrated business management systems that real businesses use every day." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "/portfolio" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "/portfolio" }],
  }),
  component: () => (
    <SiteShell>
      <PortfolioSections />
    </SiteShell>
  ),
});
