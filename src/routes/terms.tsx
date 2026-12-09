import { createFileRoute } from "@tanstack/react-router";
import { SiteShell } from "@/components/SiteShell";
import { TermsSections } from "@/components/LegalSections";

export const Route = createFileRoute("/terms")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Terms of Service | Webbora" },
      { name: "description", content: "Webbora's Terms of Service covering quotations, payments, timelines, intellectual property, liability and governing law in Kenya." },
      { property: "og:title", content: "Terms of Service | Webbora" },
      { property: "og:description", content: "The terms that govern Webbora's web design and development services." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "/terms" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "/terms" }],
  }),
  component: Terms,
});

function Terms() {
  return (
    <SiteShell>
      <TermsSections />
    </SiteShell>
  );
}
