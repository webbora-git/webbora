/* Webbora Studio service worker. It only makes the dashboard installable and quick to reopen, and shows a friendly page with no
 * network. It never stores pages, client data or server answers, so nobody can be shown someone else's records or stale data.
 * It only controls /dashboard. Bump VERSION to drop old caches. */
const VERSION = "v1";
const ASSETS = `studio-assets-${VERSION}`;
const OFFLINE = "/dashboard-offline.html";

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(ASSETS).then((c) => c.addAll([OFFLINE, "/dashboard-icons/icon-192.png"])).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith("studio-") && k !== ASSETS).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // Built files carry a hash in their name and never change, so they are kept.
  if (url.pathname.startsWith("/assets/") || url.pathname.startsWith("/dashboard-icons/")) {
    e.respondWith(caches.open(ASSETS).then(async (c) => { const hit = await c.match(req); if (hit) return hit; const res = await fetch(req); if (res.ok) c.put(req, res.clone()); return res; }));
    return;
  }
  // Pages: always from the network. With no network, show the offline page instead of any old copy.
  if (req.mode === "navigate") e.respondWith(fetch(req).catch(() => caches.match(OFFLINE)));
});
