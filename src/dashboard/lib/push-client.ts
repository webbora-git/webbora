import { pushConfig, removePushSub, savePushSub } from "../api/push.functions";

const b64 = (s: string) => { const p = "=".repeat((4 - (s.length % 4)) % 4), r = atob((s + p).replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from(r, (c) => c.charCodeAt(0)); };
export const pushSupported = () => typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

async function reg() {
  await navigator.serviceWorker.register("/dashboard-sw.js", { scope: "/dashboard" }).catch(() => undefined);
  return navigator.serviceWorker.ready;
}
export async function pushState(): Promise<"unsupported" | "blocked" | "on" | "off"> {
  if (!pushSupported()) return "unsupported";
  if (Notification.permission === "denied") return "blocked";
  const sub = await (await reg()).pushManager.getSubscription();
  return sub && Notification.permission === "granted" ? "on" : "off";
}
export async function enablePush(): Promise<void> {
  const { key } = await pushConfig();
  if (!key) throw new Error("Notifications are not set up on the server yet. An administrator needs to add the VAPID keys.");
  if ((await Notification.requestPermission()) !== "granted") throw new Error("Your browser did not allow notifications. Allow them for this site in the browser settings and try again.");
  const r = await reg();
  const sub = (await r.pushManager.getSubscription()) ?? (await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(key) }));
  const j = sub.toJSON();
  await savePushSub({ data: { endpoint: sub.endpoint, keys: { p256dh: j.keys?.["p256dh"] ?? "", auth: j.keys?.["auth"] ?? "" } } });
}
export async function disablePush(): Promise<void> {
  if (!pushSupported()) return;
  const sub = await (await reg()).pushManager.getSubscription();
  if (!sub) return;
  await removePushSub({ data: { endpoint: sub.endpoint } }).catch(() => undefined);
  await sub.unsubscribe().catch(() => undefined);
}
