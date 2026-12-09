// Webbora contact details: change them here and every button on the site follows.
export type Inbox = "hello" | "support" | "info";

export const contact = {
  // PLACEHOLDER: replace with the real WhatsApp line (country code, no "+" or spaces).
  whatsappNumber: "254700000000",
  // PLACEHOLDER inboxes: replace with the real ones.
  // hello: new projects and quotes. support: existing clients with a live site. info: general, legal and privacy questions.
  emails: {
    hello: "hello@webbora.co.ke",
    support: "support@webbora.co.ke",
    info: "info@webbora.co.ke",
  } satisfies Record<Inbox, string>,
};

/** The inbox a visitor should write to from a given page: legal pages go to info, everything else to hello. */
export const inboxForPath = (pathname: string): Inbox =>
  /^\/(privacy|terms)(\/|$)/.test(pathname) ? "info" : "hello";

/** The inbox for a chat message: existing clients asking for help go to support, everyone else to hello. */
export const inboxForMessage = (text: string): Inbox => {
  const t = text.toLowerCase();
  if (/\b(help with my (project|site|website)|support|not working|broken|bug|down|login|existing client)\b/.test(t)) return "support";
  if (/\b(privacy|terms|invoice|billing|legal)\b/.test(t)) return "info";
  return "hello";
};

export const whatsappLink = (text = "Hi Webbora, I'd like to talk about a project.") =>
  `https://wa.me/${contact.whatsappNumber}?text=${encodeURIComponent(text)}`;

export const emailLink = (subject: string, body: string, inbox: Inbox = "hello") =>
  `mailto:${contact.emails[inbox]}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
