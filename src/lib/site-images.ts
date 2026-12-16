// Every picture on the site with its alt text (a short, plain description of what the picture shows).
// The pictures live in src/assets as real files. The prompts used to make them live in docs/image-prompts.md.
import valley from "@/assets/painted-valley.jpg";
import peaks from "@/assets/painted-peaks.jpg";
import pines from "@/assets/painted-pines.jpg";
import clouds from "@/assets/painted-clouds.jpg";
import ibmsShowcase from "@/assets/ibms-showcase.jpg";
import studio from "@/assets/studio-sunset.jpg";
import mockWeb from "@/assets/mock-websites.jpg";
import mockApp from "@/assets/mock-webapps.jpg";
import mockSys from "@/assets/mock-systems.jpg";
import mockAi from "@/assets/mock-ai.jpg";
import founder from "@/assets/founder-portrait.jpg";
import midnight from "@/assets/midnight-news.jpg";
import shop from "@/assets/case-retail.jpg";
import school from "@/assets/case-schools.jpg";
import hospital from "@/assets/case-clinics.jpg";
import eliteWood from "@/assets/work-elitewood.jpg";
import hodii from "@/assets/hodii-showcase.jpg";
import trucking from "@/assets/work-trucking.jpg";
import laundry from "@/assets/work-laundry.jpg";
import moving from "@/assets/work-moving.jpg";
import juice from "@/assets/work-juice.jpg";
import charity from "@/assets/work-charity.jpg";
import burger from "@/assets/work-burger.jpg";
import vegetables from "@/assets/work-vegetables.jpg";

export type SiteImage = { src: string; alt: string; ph?: string };

export const paintings = {
  valley: {
    src: valley,
    ph: "var(--ph-valley)",
    alt: "Painting of a young man sitting on a mossy rock with a laptop, looking out over a green valley with a river, a village and a tall snow-capped mountain.",
  },
  peaks: {
    src: peaks,
    ph: "var(--ph-peaks)",
    alt: "Painting of snow-capped mountains glowing at dawn, mist over forested hills, a still lake and a wooden gazebo among pine trees.",
  },
  pines: {
    src: pines,
    ph: "var(--ph-pines)",
    alt: "Painting of layered forested hills sinking into pink and violet mist at sunset, seen from a ridge framed by pine trees.",
  },
  clouds: {
    src: clouds,
    ph: "var(--ph-clouds)",
    alt: "Painting of soft white clouds rising on both sides of a calm lavender-blue sky.",
  },
  studio: {
    src: studio,
    ph: "var(--ph-studio)",
    alt: "Painting of a warm software studio at golden hour, with wooden desks, monitors showing code, plants and tall windows over a city skyline.",
  },
} satisfies Record<string, SiteImage>;

export const products = {
  websites: {
    src: mockWeb,
    ph: "var(--ph-websites)",
    alt: "A laptop and a phone on an oak desk, both showing the homepage of an online skincare shop, next to a cup of coffee and wrapped parcels.",
  },
  webapps: {
    src: mockApp,
    ph: "var(--ph-webapps)",
    alt: "A developer at a co-working space in Nairobi looking at a booking dashboard with summary cards and charts on a large monitor.",
  },
  systems: {
    src: mockSys,
    ph: "var(--ph-systems)",
    alt: "A laptop and a tablet showing a stock management system with colour-coded stock levels, in an office overlooking a tidy warehouse.",
  },
  ai: {
    src: mockAi,
    ph: "var(--ph-ai)",
    alt: "A laptop showing a dark sales dashboard with an assistant chat panel, on a desk by a window over the Nairobi skyline at night.",
  },
} satisfies Record<string, SiteImage>;

/** The real IBMS dashboard: the client record on a laptop, the overview in dark, and billing on a phone. */
export const ibms: SiteImage = {
  src: ibmsShowcase,
  ph: "var(--ph-systems)",
  alt: "The IBMS dashboard: a client record on a laptop, the overview in dark mode beside it and the billing page on a phone.",
};

export const cases = {
  retail: {
    src: shop,
    ph: "var(--ph-retail)",
    alt: "A shopkeeper at the till of a modern Nairobi supermarket serving a customer who is paying with M-Pesa on her phone.",
  },
  schools: {
    src: school,
    ph: "var(--ph-schools)",
    alt: "A school bursar checking fee records on a laptop in her office, with students in maroon uniforms walking across the school grounds outside.",
  },
  clinics: {
    src: hospital,
    ph: "var(--ph-clinics)",
    alt: "A receptionist at a modern private clinic in Nairobi booking in a patient at the front desk.",
  },
} satisfies Record<string, SiteImage>;

export const people = {
  founder: {
    src: founder,
    ph: "var(--ph-founder)",
    alt: "Portrait of Alexander Mbelenzi, founder of Webbora, smiling in a black knit sweater in front of a window at sunset.",
  },
} satisfies Record<string, SiteImage>;

// Portfolio: featured client work (Midnight News is a screenshot of the live site; Hodii's real screenshots come later).
export const featuredWork = {
  midnight: {
    src: midnight,
    ph: "var(--ph-midnight)",
    alt: "Screenshot of the Midnight News homepage, with a live headline ticker, a large lead story and side cards for the Midnight Report and world news.",
  },
  eliteWood: {
    src: eliteWood,
    ph: "var(--ph-elitewood)",
    alt: "Inside the Elite Wood Furniture showroom in Ruiru: a solid wood dining set, a green sofa, a carved coffee table and a bedroom set under warm lights.",
  },
  hodii: {
    src: hodii,
    ph: "var(--ph-hodii)",
    alt: "The Hodii website: a grid of listings with photos, a listing page with its gallery and enquiry form, and the listings on a phone.",
  },
} satisfies Record<string, SiteImage>;

// Portfolio: more work (stand-in pictures until the owner supplies the real projects).
export const moreWork = {
  trucking: { src: trucking, ph: "var(--ph-trucking)", alt: "A dispatcher in a reflective vest checking a tablet beside a row of white trucks in a logistics yard at sunrise." },
  laundry: { src: laundry, ph: "var(--ph-laundry)", alt: "An attendant hanging a freshly pressed suit in a bright dry cleaner, with rails of covered shirts and neatly folded linen on the counter." },
  moving: { src: moving, ph: "var(--ph-moving)", alt: "Two movers carrying a blanket-wrapped sofa towards a moving truck packed with boxes outside an apartment block." },
  juice: { src: juice, ph: "var(--ph-juice)", alt: "A woman pouring fresh juice into glass bottles in a clean kitchen, with mangoes, passion fruit and oranges on the counter." },
  charity: { src: charity, ph: "var(--ph-charity)", alt: "Volunteers handing out flour and exercise books from a pickup outside a rural primary school, with pupils watching." },
  burger: { src: burger, ph: "var(--ph-burger)", alt: "A chef pressing burger patties on a grill, with two cheeseburgers and a basket of fries ready on the pass." },
  vegetables: { src: vegetables, ph: "var(--ph-vegetables)", alt: "A farm worker packing a box of cabbage, tomatoes and carrots in a packing shed in Limuru, with misty green hills behind." },
} satisfies Record<string, SiteImage>;

/** Gradient stand-in for each picture, shown while it loads or if it can't be found. */
export const placeholderBySrc: Record<string, string> = Object.fromEntries(
  [paintings, products, cases, people, featuredWork, moreWork].flatMap((g) => Object.values(g as Record<string, SiteImage>)).map((i) => [i.src, i.ph ?? "var(--ph-default)"]),
);
