import { createFileRoute } from "@tanstack/react-router";
import { SiteShell } from "@/components/SiteShell";
import { DocsSections } from "@/components/DocsSections";

export const Route = createFileRoute("/docs")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Webbora guide | Webbora" },
      { name: "description", content: "How to use Webbora: clients, renewals, billing, contracts, maintenance and messages, with screenshots on computer and phone." },
      { property: "og:title", content: "Webbora guide | Webbora" },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "/docs" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "/docs" }],
  }),
  component: Docs,
});

function Docs() {
  return (
    <SiteShell>
      <DocsSections />
    </SiteShell>
  );
}
