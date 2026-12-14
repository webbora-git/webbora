import { PACKAGES, plans, type PackageKey } from "@/lib/pricing";

export type Phase = { id: string; name: string; description: string; amount: number; status: "pending" | "in_progress" | "done"; progress: number; liveUrl: string; note: string; invoiceId: string | null; doneOn: string | null; dueOn?: string | undefined };
export type Fee = { id: string; label: string; kind: "once" | "monthly" | "yearly"; amount: number };
export type Term = { heading: string; body: string };
export type Draftable = { title: string; package: PackageKey; party: { name: string; address: string }; scope: string[]; phases: Phase[]; fees: Fee[]; terms: Term[] };

export const FEE_KINDS = { once: "One-time", monthly: "Every month", yearly: "Every year" } as const;
export const PHASE_STATUS = { pending: "Not started", in_progress: "In progress", done: "Done" } as const;
export const phaseTotal = (p: { amount: number }[]) => p.reduce((s, x) => s + x.amount, 0);
const pid = () => crypto.randomUUID().slice(0, 8);

/** The four phases every package is broken into. The first payment falls due when phase 1 is done. */
const SPLIT: { name: string; description: string; pct: number }[] = [
  { name: "Phase 1: UI design and mockups", description: "We design the look of every page and share mockups (for a system, a first working MVP). The first payment falls due when this phase is done.", pct: 40 },
  { name: "Phase 2: Build", description: "We turn the approved design into a working site or system. You can follow progress and open the live preview link from your dashboard.", pct: 30 },
  { name: "Phase 3: Content, testing and review", description: "We add your content, test on phones and computers, and fix what you find on the review link.", pct: 20 },
  { name: "Phase 4: Launch and handover", description: "We put it on your domain, check everything works, and hand over the logins and a short walk-through.", pct: 10 },
];
export const TERMS: Term[] = [
  { heading: "Payment", body: "Each phase is paid for when that phase is done. We send an invoice for the amount shown, and it is paid within 14 days of being issued. Payments are in Kenya shillings (KES) by M-Pesa, bank transfer or cash." },
  { heading: "Changes", body: "Small corrections inside a phase are included. New pages or features that are not listed under what is included are quoted separately before any work starts." },
  { heading: "Your content", body: "You send the text, photos and logos we need. Delays in sending them can move the dates. The content you supply stays yours." },
  { heading: "Ownership", body: "When every phase is paid for, the finished website or system belongs to you. Webbora may show the finished work in its portfolio unless you ask us not to." },
  { heading: "Management fees", body: "Hosting, domain renewals and ongoing management, if any, are the recurring fees listed above. Each is invoiced when it falls due and can be stopped with 30 days' notice." },
  { heading: "Ending the contract", body: "Either side can end this contract in writing. Work already done is paid for, and we hand over what has been built so far." },
];

/** The default contract for a package, built from the pricing page. Amounts split 40/30/20/10; the last phase takes any rounding. */
export function buildTemplate(pkg: PackageKey, clientName = "", total: number = PACKAGES[pkg].cents, dueDates: string[] = []): Draftable {
  const plan = plans[PACKAGES[pkg].plan]!;
  let left = total;
  const phases: Phase[] = SPLIT.map((s, i) => {
    const amount = i === SPLIT.length - 1 ? left : Math.floor((total * s.pct) / 100);
    left -= amount;
    return { id: pid(), name: s.name, description: s.description, amount, status: "pending", progress: 0, liveUrl: "", note: "", invoiceId: null, doneOn: null, ...(dueDates[i] ? { dueOn: dueDates[i] } : {}) };
  });
  return { title: `${PACKAGES[pkg].name} agreement`, package: pkg, party: { name: clientName, address: "" }, scope: [...plan.f], phases, fees: [], terms: TERMS.map((t) => ({ ...t })) };
}

/** Copy an earlier contract for a new client: same wording and amounts, progress and signatures cleared. */
export function copyFrom(src: Draftable, clientName: string): Draftable {
  return { title: src.title, package: src.package, party: { name: clientName, address: "" }, scope: [...src.scope], phases: src.phases.map((p) => ({ ...p, id: pid(), status: "pending", progress: 0, liveUrl: "", note: "", invoiceId: null, doneOn: null })), fees: src.fees.map((f) => ({ ...f, id: pid() })), terms: src.terms.map((t) => ({ ...t })) };
}
export const newPhaseId = pid;

/** Ranks earlier contracts by how close they are to what is wanted: same package matters most, then price, then same client. */
export function similarity(want: { package: PackageKey; total: number; clientId: string }, c: { package: PackageKey; total: number; clientId: string; status: string }) {
  let s = c.package === want.package ? 60 : 0;
  const hi = Math.max(want.total, c.total, 1);
  s += 30 * (1 - Math.abs(want.total - c.total) / hi);
  if (c.clientId === want.clientId) s += 8;
  if (c.status === "signed") s += 2;
  return Math.round(s * 10) / 10;
}

/** What the signature covers. Anything a reader would rely on is here; progress and live links are not. */
export function canonical(c: Pick<Draftable, "title" | "package" | "party" | "scope" | "phases" | "fees" | "terms">) {
  return JSON.stringify({ t: c.title, k: c.package, p: [c.party.name, c.party.address], s: c.scope, ph: c.phases.map((p) => (p.dueOn ? [p.name, p.description, p.amount, p.dueOn] : [p.name, p.description, p.amount])), f: c.fees.map((f) => [f.label, f.kind, f.amount]), tm: c.terms.map((t) => [t.heading, t.body]) });
}
