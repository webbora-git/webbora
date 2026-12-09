import { createFileRoute } from "@tanstack/react-router";
import { SiteShell } from "@/components/SiteShell";
import { AboutSections } from "@/components/AboutSections";

export const Route = createFileRoute("/about")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Who we are | Webbora" },
      { name: "description", content: "Webbora is an online software company started by Alexander Mbelenzi. More than 200 engineers, and every project gets its own team." },
      { property: "og:title", content: "Who we are | Webbora" },
      { property: "og:description", content: "200+ engineers, fully online, and one team for every project." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "/about" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "/about" }],
  }),
  component: About,
});

function About() {
  return (
    <SiteShell>
      <AboutSections />
    </SiteShell>
  );
}
