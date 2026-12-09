import { createFileRoute } from "@tanstack/react-router";
import { SiteShell } from "@/components/SiteShell";
import { ContactSections } from "@/components/ContactSections";

export const Route = createFileRoute("/contact")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Contact us | Webbora" },
      { name: "description", content: "Chat with Webbora, message us on WhatsApp or send an email. We reply within minutes, and never later than 24 hours." },
      { property: "og:title", content: "Contact us | Webbora" },
      { property: "og:description", content: "Start a project with Webbora. Free support, any time." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "/contact" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "/contact" }],
  }),
  component: () => (
    <SiteShell>
      <ContactSections />
    </SiteShell>
  ),
});
