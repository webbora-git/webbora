import { useEffect, useState } from "react";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
let deferred: InstallEvent | null = null;
const subs = new Set<() => void>();
const tell = () => subs.forEach((f) => f());

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferred = e as InstallEvent; tell(); });
  window.addEventListener("appinstalled", () => { deferred = null; tell(); });
}

export const isStandalone = () => typeof window !== "undefined" && (window.matchMedia("(display-mode: standalone)").matches || !!(navigator as { standalone?: boolean }).standalone);
export const isIos = () => typeof navigator !== "undefined" && /iphone|ipad|ipod/i.test(navigator.userAgent) && !/crios|fxios/i.test(navigator.userAgent);

/** Where the app stands: installed, installable (offer Install), or neither. */
export function usePwa() {
  const [, bump] = useState(0);
  const [client, setClient] = useState(false);
  useEffect(() => { setClient(true); const f = () => bump((n) => n + 1); subs.add(f); return () => { subs.delete(f); }; }, []);
  return { standalone: client && isStandalone(), canInstall: client && !isStandalone() && (!!deferred || isIos()) };
}
export async function installApp(): Promise<void> {
  if (!deferred) { window.dispatchEvent(new Event("studio-install-help")); return; }
  await deferred.prompt(); await deferred.userChoice.catch(() => null); deferred = null; tell();
}
/** The service worker only ever controls /dashboard. */
export function registerStudioWorker() {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
  void navigator.serviceWorker.register("/dashboard-sw.js", { scope: "/dashboard" }).catch(() => undefined);
}
