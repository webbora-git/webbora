import { Children, Fragment, createContext, isValidElement, useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown } from "lucide-react";

/**
 * While something is open (menu, dropdown, dialog) the browser's Back button closes it first.
 * An entry is added to the history when it opens and taken off again when it closes any other way.
 * `dismiss(after)` closes it and then runs `after`, so a link inside the overlay does not leave a stray entry behind.
 */
export function useBackClose(open: boolean, close: () => void) {
  const closeRef = useRef(close); closeRef.current = close;
  const pending = useRef<(() => void) | null>(null);
  const live = useRef(false);
  useEffect(() => {
    if (!open || typeof window === "undefined") return;
    const marker = Math.random().toString(36).slice(2);
    window.history.pushState({ ...(window.history.state ?? {}), __overlay: marker }, "");
    live.current = true;
    let viaBack = false;
    const onPop = () => { viaBack = true; live.current = false; closeRef.current(); const f = pending.current; pending.current = null; if (f) setTimeout(f, 0); };
    window.addEventListener("popstate", onPop, { once: true });
    return () => {
      window.removeEventListener("popstate", onPop); live.current = false;
      if (!viaBack && (window.history.state as { __overlay?: string } | null)?.__overlay === marker) window.history.back();
    };
  }, [open]);
  return useCallback((after?: () => void) => {
    if (live.current) { pending.current = after ?? null; window.history.back(); } else { closeRef.current(); if (after) after(); }
  }, []);
}

type Opt = { value: string; label: ReactNode; text: string; disabled: boolean };
const textOf = (n: ReactNode): string => (typeof n === "string" || typeof n === "number" ? String(n) : Array.isArray(n) ? n.map(textOf).join("") : isValidElement(n) ? textOf((n.props as { children?: ReactNode }).children) : "");
function collect(children: ReactNode, out: Opt[] = []): Opt[] {
  Children.forEach(children, (c) => {
    if (!isValidElement(c)) return;
    const p = c.props as { value?: string | number; children?: ReactNode; disabled?: boolean };
    if (c.type === Fragment) collect(p.children, out);
    else if (c.type === "option") out.push({ value: String(p.value ?? textOf(p.children)), label: p.children, text: textOf(p.children), disabled: !!p.disabled });
  });
  return out;
}

type SelectProps = { value: string; onChange: (e: ChangeEvent<HTMLSelectElement>) => void; children: ReactNode; className?: string; required?: boolean; disabled?: boolean; id?: string; "aria-label"?: string; name?: string };
const ChoiceCtx = createContext(0); void ChoiceCtx;

/** A drop-in replacement for a native select: our own rounded list, same props, same onChange(e.target.value). */
export function Select({ value, onChange, children, className = "", required, disabled, id, name, ...rest }: SelectProps) {
  const opts = useMemo(() => collect(children), [children]);
  const [open, setOpen] = useState(false), [hi, setHi] = useState(0);
  const btn = useRef<HTMLButtonElement>(null), list = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ left: number; top: number; width: number; up: boolean; max: number }>({ left: 0, top: 0, width: 0, up: false, max: 288 });
  const uid = useId(), ident = id ?? uid;
  const dismiss = useBackClose(open, () => setOpen(false));
  const cur = opts.find((o) => o.value === value);
  const place = useCallback(() => {
    const r = btn.current?.getBoundingClientRect(); if (!r) return;
    const below = window.innerHeight - r.bottom - 12, above = r.top - 12, up = below < 200 && above > below;
    setBox({ left: r.left, top: up ? r.top - 6 : r.bottom + 6, width: r.width, up, max: Math.max(140, Math.min(288, up ? above : below)) });
  }, []);
  useLayoutEffect(() => { if (open) place(); }, [open, place]);
  useEffect(() => {
    if (!open) return;
    const off = (e: Event) => { if (e.type === "scroll" && list.current?.contains(e.target as Node)) return; place(); };
    window.addEventListener("resize", off); window.addEventListener("scroll", off, true);
    const down = (e: PointerEvent) => { const t = e.target as Node; if (!list.current?.contains(t) && !btn.current?.contains(t)) dismiss(); };
    document.addEventListener("pointerdown", down);
    return () => { window.removeEventListener("resize", off); window.removeEventListener("scroll", off, true); document.removeEventListener("pointerdown", down); };
  }, [open, place, dismiss]);
  useEffect(() => { if (open) list.current?.querySelector<HTMLElement>("[data-hi='true']")?.scrollIntoView({ block: "nearest" }); }, [open, hi]);

  const pick = (o: Opt) => {
    if (o.disabled) return;
    onChange({ target: { value: o.value, name: name ?? "" }, currentTarget: { value: o.value, name: name ?? "" } } as unknown as ChangeEvent<HTMLSelectElement>);
    dismiss(); btn.current?.focus();
  };
  const openList = () => { setHi(Math.max(0, opts.findIndex((o) => o.value === value))); setOpen(true); };
  const key = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (!open) { if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) { e.preventDefault(); openList(); } return; }
    const step = (d: number) => { let i = hi; for (let n = 0; n < opts.length; n++) { i = (i + d + opts.length) % opts.length; if (!opts[i]!.disabled) break; } setHi(i); };
    if (e.key === "ArrowDown") { e.preventDefault(); step(1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); step(-1); }
    else if (e.key === "Home") { e.preventDefault(); setHi(0); }
    else if (e.key === "End") { e.preventDefault(); setHi(opts.length - 1); }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); const o = opts[hi]; if (o) pick(o); }
    else if (e.key === "Escape" || e.key === "Tab") { if (e.key === "Escape") e.preventDefault(); dismiss(); }
    else if (e.key.length === 1) { const i = opts.findIndex((o, n) => n > hi && o.text.toLowerCase().startsWith(e.key.toLowerCase())); const j = i >= 0 ? i : opts.findIndex((o) => o.text.toLowerCase().startsWith(e.key.toLowerCase())); if (j >= 0) setHi(j); }
  };
  const compact = /rounded-full/.test(className);

  return (
    <>
      <button ref={btn} id={ident} type="button" role="combobox" aria-haspopup="listbox" aria-expanded={open} aria-controls={`${ident}-list`} aria-label={rest["aria-label"]} disabled={disabled}
        onClick={() => (open ? dismiss() : openList())} onKeyDown={key}
        className={`${className.includes("rounded") ? "" : "rounded-xl "}flex min-h-11 w-full items-center justify-between gap-3 bg-surface py-2.5 pl-3.5 pr-3 text-left text-sm text-ink outline-none ring-1 ring-ink/10 transition hover:ring-ink/25 focus-visible:ring-2 focus-visible:ring-violet/60 disabled:opacity-50 ${open ? "ring-2 ring-violet/40" : ""} ${className}`}>
        <span className={`min-w-0 flex-1 truncate ${cur ? "" : "text-taupe"}`}>{cur ? cur.label : "Choose…"}</span>
        <ChevronDown aria-hidden className={`size-4 shrink-0 text-taupe transition-transform ${open ? "rotate-180" : ""} ${compact ? "" : "mr-0.5"}`} />
      </button>
      {required && <input tabIndex={-1} aria-hidden="true" required value={value} onChange={() => undefined} className="pointer-events-none absolute h-0 w-0 opacity-0" />}
      {open && typeof document !== "undefined" && createPortal(
        <div ref={list} id={`${ident}-list`} role="listbox" aria-labelledby={ident}
          style={{ position: "fixed", left: box.left, width: Math.max(box.width, 160), ...(box.up ? { bottom: window.innerHeight - box.top } : { top: box.top }), maxHeight: box.max, zIndex: 90 }}
          className="overflow-y-auto overscroll-contain rounded-2xl border border-ink/10 bg-paper p-2 shadow-[var(--pop-shadow)] [animation:pop-in_.12s_ease-out]">
          {opts.map((o, i) => {
            const on = o.value === value;
            return (
              <div key={o.value + i} role="option" aria-selected={on} aria-disabled={o.disabled || undefined} data-hi={i === hi} onPointerEnter={() => setHi(i)} onClick={() => pick(o)}
                className={`flex min-h-10 cursor-pointer items-center justify-between gap-3 rounded-xl py-2 pl-3 pr-3 text-sm ${i === hi ? "bg-ink/[0.07]" : ""} ${on ? "font-bold" : ""} ${o.disabled ? "cursor-not-allowed opacity-40" : ""}`}>
                <span className="min-w-0 flex-1 break-words">{o.label}</span>{on && <Check aria-hidden className="size-4 shrink-0" />}
              </div>
            );
          })}
        </div>, document.body)}
    </>
  );
}

/** Our own confirmation dialog, used instead of the browser's. Closes on Back and Escape. */
export function Dialog({ open, onClose, title, children, actions }: { open: boolean; onClose: () => void; title: string; children?: ReactNode; actions: ReactNode }) {
  const dismiss = useBackClose(open, onClose);
  useEffect(() => { if (!open) return; const k = (e: KeyboardEvent) => { if (e.key === "Escape") dismiss(); }; document.addEventListener("keydown", k); return () => document.removeEventListener("keydown", k); }, [open, dismiss]);
  if (!open || typeof document === "undefined") return null;
  return createPortal(
    <div className="fixed inset-0 z-[95] grid place-items-center bg-ink/40 p-4 backdrop-blur-sm" onPointerDown={(e) => { if (e.target === e.currentTarget) dismiss(); }}>
      <div role="dialog" aria-modal="true" aria-label={title} className="w-full max-w-sm space-y-4 rounded-3xl bg-paper p-6 shadow-2xl [animation:pop-in_.15s_ease-out]">
        <h2 className="text-lg font-bold">{title}</h2>
        {children && <div className="text-sm text-taupe">{children}</div>}
        <div className="flex flex-wrap justify-end gap-2">{actions}</div>
      </div>
    </div>, document.body);
}
