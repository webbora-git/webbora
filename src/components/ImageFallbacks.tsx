import { useEffect } from "react";
import { placeholderBySrc } from "@/lib/site-images";

const BLANK = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

// Matching gradient behind every site picture, written as plain CSS so the server and browser
// render identical markup (touching <img> attributes before hydration causes mismatches).
const css =
  "img{background:var(--ph-default)}" +
  Object.entries(placeholderBySrc)
    .map(([src, ph]) => `img[src="${src.replace(/"/g, '\\"')}"]{background:${ph}}`)
    .join("");

/** If a picture can't be found, only its gradient shows. */
export function ImageFallbacks() {
  useEffect(() => {
    const fail = (img: HTMLImageElement) => {
      if (img.getAttribute("src") === BLANK) return;
      img.style.background = placeholderBySrc[img.getAttribute("src") ?? ""] ?? "var(--ph-default)";
      img.dataset["missing"] = "true";
      img.src = BLANK;
    };
    const onError = (e: Event) => { if (e.target instanceof HTMLImageElement) fail(e.target); };
    document.addEventListener("error", onError, true);
    document.querySelectorAll("img").forEach((i) => { if (i.complete && i.naturalWidth === 0 && i.getAttribute("src")) fail(i); });
    return () => document.removeEventListener("error", onError, true);
  }, []);
  return <style dangerouslySetInnerHTML={{ __html: css }} />;
}
