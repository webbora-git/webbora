import { createFileRoute } from "@tanstack/react-router";
import { SiteShell } from "@/components/SiteShell";
import { PrivacySections } from "@/components/LegalSections";

export const Route = createFileRoute("/privacy")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Privacy Policy | Webbora" },
      { name: "description", content: "How Webbora collects, uses and protects personal data under the Kenya Data Protection Act, 2019." },
      { property: "og:title", content: "Privacy Policy | Webbora" },
      { property: "og:description", content: "How Webbora handles personal data under the Kenya Data Protection Act, 2019." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "/privacy" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "/privacy" }],
  }),
  component: Privacy,
});

function Privacy() {
  return (
    <SiteShell>
      <PrivacySections />
    </SiteShell>
  );
}
