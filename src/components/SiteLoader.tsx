import { useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";

/** Webbora start-up screen: shows until the page and its first pictures are ready (max ~3s). */
export function SiteLoader() {
  const [state, setState] = useState<"on" | "leaving" | "off">("on");
  useEffect(() => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      document.documentElement.dataset["ready"] = "true";
      setState("leaving");
      setTimeout(() => setState("off"), 700);
    };
    if (document.readyState === "complete") setTimeout(finish, 350);
    else window.addEventListener("load", finish, { once: true });
    const cap = setTimeout(finish, 3000);
    return () => { clearTimeout(cap); window.removeEventListener("load", finish); };
  }, []);
  const onDocs = useRouterState({ select: (r) => r.location.pathname.startsWith("/docs") });
  if (state === "off" || onDocs) return null;
  return (
    <div className="site-loader" data-leaving={state === "leaving"} role="status" aria-label="Loading Webbora">
      <div className="site-loader-mark">
        <svg viewBox="0 0 32 32" aria-hidden="true">
          <rect width="32" height="32" rx="9" className="site-loader-tile" />
          <path d="M8 11l3.6 10L16 13.5 20.4 21 24 11" className="site-loader-w" />
        </svg>
        <span className="site-loader-ring" />
      </div>
      <span className="site-loader-word">Webbora</span>
      <span className="site-loader-bar"><span /></span>
    </div>
  );
}
