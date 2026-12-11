/** The three desks a client can write to. Every message also reaches the owner and administrators. */
export const CHANNELS = { support: "Support", business: "Business", finance: "Finance" } as const;
export type Channel = keyof typeof CHANNELS;
export const CHANNEL_KEYS = Object.keys(CHANNELS) as Channel[];
export const isChannel = (s: string): s is Channel => s in CHANNELS;

/** Which desks a role covers when nobody has chosen otherwise. */
export const DEFAULT_CHANNELS: Record<string, Channel[]> = {
  finance_manager: ["finance"], billing_clerk: ["finance"], support_agent: ["support"], developer: ["support"], project_manager: ["support"], designer: ["support"],
  domain_hosting_manager: ["support"], sales: ["business"], account_manager: ["business", "support"],
};
/** Which desks a client sign-in may write to. A viewer cannot write at all. */
export const CLIENT_CHANNELS: Record<string, Channel[]> = { client_owner: ["support", "business", "finance"], client_billing: ["finance", "support"] };

export type Routing = { channels: Channel[] | null; clients: string[] | null };

export function channelsOf(role: string, routing?: { channels: string[] | null } | null): Channel[] {
  return routing?.channels ? routing.channels.filter(isChannel) : DEFAULT_CHANNELS[role] ?? [];
}

type Handler = { id: string; role: string; routing?: { channels: string[] | null; clients: string[] | null } | null };
/**
 * Who answers a client's message on a desk. If someone has been given this client by name (and covers the desk), only they answer it,
 * so it stays out of the shared pool. Otherwise everyone on the desk who has not been limited to named clients answers it.
 * The owner and administrators always see it and are added separately.
 */
export function handlersFor(staff: Handler[], clientId: string, channel: Channel): string[] {
  const covers = (m: Handler) => channelsOf(m.role, m.routing).includes(channel);
  const dedicated = staff.filter((m) => m.routing?.clients?.includes(clientId) && covers(m));
  if (dedicated.length) return dedicated.map((m) => m.id);
  return staff.filter((m) => covers(m) && !m.routing?.clients).map((m) => m.id);
}

const URL_RE = /https?:\/\/[^\s<>"']+/g;
/** Splits text into plain parts and web links. Only http and https addresses become links. */
export function splitLinks(text: string): { t: string; link: boolean }[] {
  const out: { t: string; link: boolean }[] = []; let last = 0;
  for (const m of text.matchAll(URL_RE)) {
    const i = m.index ?? 0; let u = m[0]; const trail = /[.,;:!?)\]]+$/.exec(u)?.[0] ?? ""; if (trail) u = u.slice(0, -trail.length);
    if (i > last) out.push({ t: text.slice(last, i), link: false });
    out.push({ t: u, link: true }); last = i + u.length;
  }
  if (last < text.length) out.push({ t: text.slice(last), link: false });
  return out;
}
export const threadId = {
  board: "board",
  dm: (a: string, b: string) => `dm:${[a, b].sort().join(":")}`,
  client: (clientId: string, channel: Channel) => `client:${clientId}:${channel}`,
};
