import { createFileRoute } from "@tanstack/react-router";
import { DocsSections } from "@/components/DocsSections";

const T = "IBMS documentation", D = "How the integrated business management system works: clients, renewals, billing, contracts, maintenance, messaging, the client portal, roles and security.";

export const Route = createFileRoute("/docs")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: T },
      { name: "description", content: D },
      { name: "author", content: "IBMS" },
      { property: "og:title", content: T },
      { property: "og:description", content: D },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "/docs" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "/docs" }],
  }),
  component: DocsSections,
});
