import { createContext, useCallback, useContext, useState, type ButtonHTMLAttributes, type HTMLAttributes, type ReactNode } from "react";
import { reauth } from "../api/auth.functions";
import { useBackClose } from "./overlay";

export const Card = ({ className = "", ...p }: HTMLAttributes<HTMLElement>) => (
  <section className={`min-w-0 rounded-2xl border border-ink/10 bg-paper p-5 text-ink shadow-sm sm:p-6 ${className}`} {...p} />
);
export function PasswordInput({ className, ...rest }: Omit<React.InputHTMLAttributes<HTMLInputElement>, "type">) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input {...rest} type={show ? "text" : "password"} className={`${className ?? inputCls} pr-12`} />
      <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? "Hide password" : "Show password"} aria-pressed={show} className="absolute right-1 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-taupe transition hover:text-ink focus-visible:ring-2 focus-visible:ring-violet/60">
        {show ? (
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.1A10 10 0 0 1 12 5c5 0 8.5 4 10 7a15 15 0 0 1-3.2 4.2M6.6 6.6A15 15 0 0 0 2 12c1.5 3 5 7 10 7a10 10 0 0 0 4-.8" /></svg>
        ) : (
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 12c1.5-3 5-7 10-7s8.5 4 10 7c-1.5 3-5 7-10 7S3.5 15 2 12z" /><circle cx="12" cy="12" r="3" /></svg>
        )}
      </button>
    </div>
  );
}

export const inputCls = "min-h-11 w-full rounded-xl bg-surface px-3 py-2.5 text-sm text-ink outline-none ring-1 ring-ink/10 transition placeholder:text-taupe focus:ring-2 focus:ring-violet/60";
const btn = "inline-flex h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-5 text-sm font-bold transition active:scale-[.98] disabled:pointer-events-none disabled:opacity-50";
export const Btn = ({ className = "", tone = "dark", ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: "dark" | "light" | "danger" }) => (
  <button type="button" className={`${btn} ${tone === "dark" ? "border border-ink/15 bg-ink text-cream hover:border-ink/40" : tone === "danger" ? "bg-danger text-on-danger" : "bg-paper text-ink ring-1 ring-ink/10 hover:bg-surface"} ${className}`} {...p} />
);
export const Field = ({ label, hint, children }: { label: string; hint?: string | undefined; children: ReactNode }) => (
  <label className="block text-sm"><span className="mb-1.5 block font-semibold text-ink">{label}</span>{children}{hint && <span className="mt-1 block text-xs text-taupe">{hint}</span>}</label>
);
export const Chip = ({ children, tone = "plain" }: { children: ReactNode; tone?: "plain" | "good" | "warn" | "bad" }) => (
  <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold ${tone === "good" ? "bg-mint text-mint-ink" : tone === "warn" ? "bg-peach/60 text-ink" : tone === "bad" ? "bg-bad-bg text-bad-ink" : "bg-surface-deep text-ink"}`}>{children}</span>
);
export const PageTitle = ({ title, children }: { title: string; children?: ReactNode }) => (
  <div className="mb-5 flex flex-wrap items-end justify-between gap-3"><h1 className="text-2xl font-extrabold text-ink md:text-3xl">{title}</h1>{children && <div className="flex w-full flex-wrap gap-2 md:w-auto md:shrink-0">{children}</div>}</div>
);
export const Stat = ({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) => (
  <div className="rounded-2xl border border-ink/10 bg-paper p-5 shadow-sm"><p className="text-sm text-taupe">{label}</p><p className="mt-1 text-3xl font-extrabold">{value}</p>{hint && <p className="mt-1 text-xs text-taupe">{hint}</p>}</div>
);
export const Notice = ({ tone = "bad", children }: { tone?: "bad" | "good" | "warn"; children: ReactNode }) => (
  <p role={tone === "bad" ? "alert" : "status"} className={`rounded-xl px-4 py-3 text-sm ${tone === "bad" ? "bg-bad-bg text-bad-ink" : tone === "warn" ? "bg-warn-bg text-warn-ink" : "bg-mint text-mint-ink"}`}>{children}</p>
);
export const when = (iso: string | null) => (iso ? new Date(iso).toLocaleString("en-KE", { dateStyle: "medium", timeStyle: "short" }) : "Never");
export const message = (e: unknown) => {
  if (!(e instanceof Error)) return "Something went wrong.";
  if (e.message.startsWith("[")) {
    try { const first = (JSON.parse(e.message) as { message?: string; path?: string[] }[])[0]; if (first?.message) return `${first.path?.length ? `${first.path.join(" ")}: ` : ""}${first.message}`; } catch { /* not JSON */ }
    return "Please check the details you entered.";
  }
  return e.message;
};

/** Sensitive actions ask for the password again when the last sign-in is more than 30 minutes old. */
type Run = <T>(fn: () => Promise<T>) => Promise<T>;
const ReauthCtx = createContext<Run>((fn) => fn());
export const useReauth = () => useContext(ReauthCtx);
export function ReauthProvider({ children }: { children: ReactNode }) {
  const [ask, setAsk] = useState<null | { ok: () => void; no: () => void }>(null);
  const [pw, setPw] = useState(""), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const dismissAsk = useBackClose(!!ask, () => { ask?.no(); setAsk(null); });
  const run: Run = useCallback(async (fn) => {
    try { return await fn(); } catch (e) {
      if (!(e instanceof Error) || !e.message.includes("REAUTH")) throw e;
      await new Promise<void>((ok, no) => setAsk({ ok, no }));
      return fn();
    }
  }, []);
  const submit = async () => {
    setBusy(true); setErr("");
    try { await reauth({ data: { password: pw } }); setPw(""); ask?.ok(); setAsk(null); } catch (e) { setErr(message(e)); } finally { setBusy(false); }
  };
  return (
    <ReauthCtx.Provider value={run}>
      {children}
      {ask && (
        <div className="fixed inset-0 z-[80] grid place-items-center bg-ink/40 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Confirm your password">
          <form className="w-full max-w-sm space-y-4 rounded-[1.5rem] bg-paper p-6 shadow-2xl" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
            <h2 className="text-lg font-medium">Confirm it is you</h2>
            <p className="text-sm text-taupe">This action is sensitive. Enter your password to continue.</p>
            <PasswordInput autoFocus autoComplete="current-password" className={inputCls} value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Your password" />
            {err && <Notice>{err}</Notice>}
            <div className="flex justify-end gap-2"><Btn tone="light" onClick={() => dismissAsk()}>Cancel</Btn><Btn type="submit" disabled={busy || !pw}>Continue</Btn></div>
          </form>
        </div>
      )}
    </ReauthCtx.Provider>
  );
}
