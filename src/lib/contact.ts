// Webbora contact details: change them here and every button on the site follows.
export type Inbox = "business" | "support" | "info";

export const contact = {
  // The company phone and WhatsApp line (country code, no "+" or spaces).
  phone: "254188072725",
  whatsappNumber: "254188072725",
  // business: new projects and quotes. support: existing clients with a live site. info: general, legal and privacy questions.
  // These three are the only company inboxes.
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
