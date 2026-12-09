import { createFileRoute } from "@tanstack/react-router";
import { SiteShell } from "@/components/SiteShell";
import { HowWeWorkSections } from "@/components/HowWeWorkSections";

export const Route = createFileRoute("/how-we-work")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "How we work | Webbora" },
      { name: "description", content: "Four steps from first call to launch: a fixed price, designs you approve first, a demo every week and support after." },
      { property: "og:title", content: "How we work | Webbora" },
      { property: "og:description", content: "Four steps from first call to launch, with the cost clear at every stage." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "/how-we-work" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "/how-we-work" }],
  }),
  component: HowWeWork,
});

function HowWeWork() {
  return (
    <SiteShell>
      <HowWeWorkSections />
    </SiteShell>
  );
}
