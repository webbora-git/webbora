// The packages shown in "Our Pricing" on the home page. The contract template in the dashboard reads the same list,
// so a price or feature changed here changes new contracts too.
export const plans = [
  { t: "Starter Website", p: "5,000", pre: "KES", d: "A simple website that gets your business online, so customers can find you and contact you.", f: ["Up to 5 pages", "Designed for your brand", "Works well on phones", "Contact form and WhatsApp button", "Ready in 1 to 2 weeks"] },
  { t: "Business Website", p: "15,000", pre: "KES", d: "A bigger website that can show your products, bookings or listings, and that you can update yourself.", f: ["Up to 10 pages", "Connects to a database", "You can edit the content yourself", "Google search setup and visitor stats", "Ready in 3 to 5 weeks"], key: "Connects to a database", featured: true },
  { t: "Web App / System", p: "50,000+", pre: "From KES", d: "Software built around the way your business actually runs. Most start at KES 50,000. We agree the final price with you after a free call.", f: ["Logins and staff roles", "Dashboards and reports", "M-Pesa and other integrations", "Support after launch"] },
];

/** Package keys used by contracts. Starter and Business have a fixed price; Web App / System starts at KES 50,000 and the final price is agreed after a call. */
export const PACKAGES = {
  starter: { plan: 0, name: "Starter Website", cents: 500000 },
  business: { plan: 1, name: "Business Website", cents: 1500000 },
  custom: { plan: 2, name: "Web App / System", cents: 5000000 },
} as const;
export type PackageKey = keyof typeof PACKAGES;
export const PACKAGE_KEYS = Object.keys(PACKAGES) as PackageKey[];
