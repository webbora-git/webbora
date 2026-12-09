/** Renewal dates are typed by hand as plain calendar dates (YYYY-MM-DD) and counted in Nairobi time. */
export const KINDS = { domain: "Domain", hosting: "Hosting", email: "Mailboxes", ssl: "SSL certificate", other: "Other" } as const;
export type Kind = keyof typeof KINDS;
export const KIND_KEYS = Object.keys(KINDS) as Kind[];
export const isDateOnly = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) && new Date(`${s}T00:00:00Z`).toISOString().startsWith(s);

export const todayNairobi = (now: Date = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Nairobi", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
export const daysLeft = (expiresOn: string, today: string) => Math.round((Date.parse(`${expiresOn}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86400000);

export type Band = "expired" | "urgent" | "soon" | "ok";
export const band = (days: number): Band => (days < 0 ? "expired" : days <= 7 ? "urgent" : days <= 30 ? "soon" : "ok");

export function when(days: number) {
  if (days < -1) return `expired ${-days} days ago`;
  if (days === -1) return "expired yesterday";
  if (days === 0) return "expires today";
  if (days === 1) return "expires tomorrow";
  return `expires in ${days} days`;
}

/**
 * Which reminder, if any, should go out now. Reminders sit at the chosen day marks (for example 90, 30, 7 and 1 days before).
 * If a renewal is added when it is already inside several marks, only the closest one is sent and the wider ones are marked as
 * done, so nobody gets three messages at once. An expired renewal gets one "expired" reminder, stored as offset -1.
 */
export function dueReminder(days: number, offsets: number[], sent: number[]): { fire: number; mark: number[] } | null {
  if (days < 0) return sent.includes(-1) ? null : { fire: -1, mark: [-1] };
  const unsent = offsets.filter((o) => days <= o && !sent.includes(o));
  if (!unsent.length) return null;
  return { fire: Math.min(...unsent), mark: unsent };
}
