import * as wp from "web-push";
// web-push is CommonJS: depending on the bundler its API is on the namespace or on .default.
const webpush = ((wp as unknown as { default?: typeof wp }).default ?? wp) as typeof wp;
import type { Db } from "mongodb";
import { db } from "./db";
import { sha256 } from "./security";
import type { NotificationDoc } from "./reminders";

export type PushSub = { _id: string; memberId: string; endpoint: string; keys: { p256dh: string; auth: string }; ua: string; at: Date };

let ready: boolean | undefined;
function configure(): boolean {
  if (ready !== undefined) return ready;
  const pub = process.env["VAPID_PUBLIC_KEY"], priv = process.env["VAPID_PRIVATE_KEY"];
  if (!pub || !priv) return (ready = false);
  webpush.setVapidDetails(process.env["VAPID_SUBJECT"] || "mailto:admin@webbora.co.ke", pub, priv);
  return (ready = true);
}
export const pushPublicKey = () => (configure() ? process.env["VAPID_PUBLIC_KEY"]! : null);
export const subId = (endpoint: string) => sha256(endpoint);

/** Send a browser notification to every device the member turned notifications on for. Never throws and never blocks the caller. */
export async function pushTo(notes: Pick<NotificationDoc, "memberId" | "title" | "body" | "link">[]): Promise<void> {
  if (!notes.length || !configure()) return;
  try {
    const col = (await db()).collection<PushSub>("push_subs");
    const subs = await col.find({ memberId: { $in: [...new Set(notes.map((n) => n.memberId))] } }).toArray();
    await Promise.all(subs.flatMap((s) => notes.filter((n) => n.memberId === s.memberId).map(async (n) => {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: s.keys }, JSON.stringify({ title: n.title.slice(0, 80), body: n.body.slice(0, 120), url: n.link.startsWith("/dashboard") ? n.link : "/dashboard/notifications" }), { TTL: 3600 });
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) await col.deleteOne({ _id: s._id });
      }
    })));
  } catch { /* push is a courtesy; the in-app alert is the record */ }
}

/** Drop-in for the notifications collection: every alert that is saved is also pushed. */
export function notifCol(d: Db) {
  const col = d.collection<NotificationDoc>("notifications");
  return {
    insertMany: async (docs: NotificationDoc[]) => { const r = await col.insertMany(docs); void pushTo(docs); return r; },
    insertOne: async (doc: NotificationDoc) => { const r = await col.insertOne(doc); void pushTo([doc]); return r; },
  };
}
