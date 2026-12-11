/** Helpers for the first-party analytics. No cookies and no IP addresses are stored: a visitor is a one-way hash that changes every day. */
export const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|monitor|facebookexternalhit|curl|wget/i;
export const deviceOf = (ua: string): "mobile" | "tablet" | "desktop" => (/ipad|tablet/i.test(ua) ? "tablet" : /mobi|android|iphone/i.test(ua) ? "mobile" : "desktop");
/** Only the path is kept: no query string, no fragment, and ids or tokens in the address are not recorded. */
export const cleanPath = (p: string) => {
  const s = p.split(/[?#]/)[0] ?? "/";
  return (s.startsWith("/") ? s : `/${s}`).replace(/\/+$/, "").slice(0, 120) || "/";
};
export const refHost = (r: string, own: string) => {
  try { const h = new URL(r).hostname.replace(/^www\./, ""); return h && h !== own.replace(/^www\./, "") ? h.slice(0, 80) : ""; } catch { return ""; }
};
export const lastDays = (n: number, today: string): string[] => {
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) out.push(new Date(new Date(`${today}T00:00:00Z`).getTime() - i * 864e5).toISOString().slice(0, 10));
  return out;
};
