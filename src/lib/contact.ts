// Webbora contact details: change them here and every button on the site follows.
export type Inbox = "business" | "support" | "info";

export const contact = {
  // The company phone and WhatsApp line (country code, no "+" or spaces).
  phone: "254188072725",
  whatsappNumber: "254188072725",
  // business: new projects and quotes. support: existing clients with a live site. info: general, legal and privacy questions.
  // These three are the only company inboxes.
  // Add a full address here (for example facebook: "https://www.facebook.com/<page>") and a button for it appears in the footer.
  socials: {} as Record<string, string>,
  emails: {
    business: "business@webbora.co.ke",
    support: "support@webbora.co.ke",
    info: "info@webbora.co.ke",
  } satisfies Record<Inbox, string>,
};

/** The inbox a visitor should write to from a given page: legal pages go to info, everything else to business. */
export const inboxForPath = (pathname: string): Inbox =>
  /^\/(privacy|terms)(\/|$)/.test(pathname) ? "info" : "business";

/** The inbox for a chat message: existing clients asking for help go to support, everyone else to business. */
export const inboxForMessage = (text: string): Inbox => {
  const t = text.toLowerCase();
  if (/\b(help with my (project|site|website)|support|not working|broken|bug|down|login|existing client)\b/.test(t)) return "support";
  if (/\b(privacy|terms|invoice|billing|legal)\b/.test(t)) return "info";
  return "business";
};

export const whatsappLink = (text = "Hi Webbora, I'd like to talk about a project.") =>
  `https://wa.me/${contact.whatsappNumber}?text=${encodeURIComponent(text)}`;

export const emailLink = (subject: string, body: string, inbox: Inbox = "business") =>
  `mailto:${contact.emails[inbox]}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

const PAGES: Record<string, string> = { "/": "home page", "/about": "about page", "/how-we-work": "how we work page", "/portfolio": "portfolio", "/contact": "contact page", "/privacy": "privacy page", "/terms": "terms page" };

/**
 * The first message a visitor sends when a button takes them to the chat. It says where they came from and what the button promised,
 * so the team knows the context before reading anything else. `about` names a specific thing (a case study, a plan).
 */
export function contextMessage(pathname: string, label = "", about = ""): string {
  const page = PAGES[pathname.replace(/\/$/, "") || "/"] ?? "site";
  const l = label.toLowerCase();
  const thing = about ? ` (${about})` : "";
  let want = "I'd like to talk about a project";
  if (/free call|book/.test(l)) want = "I'd like to book a free call";
  else if (/how you work|how we work/.test(l)) want = "I'd like to tell you how my business works so you can suggest the right system";
  else if (/case stud|portfolio|similar/.test(l)) want = "I saw your work and want something similar";
  else if (/pricing|price|plan|quote/.test(l)) want = "I'd like a quote";
  else if (/support|help/.test(l)) want = "I need help with my project";
  else if (/start|get started|build/.test(l)) want = "I'd like to start a project";
  return `Hi Webbora, I'm on your ${page}${thing} and ${want}.`;
}
