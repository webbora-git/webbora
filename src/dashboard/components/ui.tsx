import { createContext, useCallback, useContext, useState, type ButtonHTMLAttributes, type HTMLAttributes, type ReactNode } from "react";
import { reauth } from "../api/auth.functions";

export const Card = ({ className = "", ...p }: HTMLAttributes<HTMLElement>) => (
  <section className={`min-w-0 rounded-2xl border border-ink/10 bg-paper p-5 text-ink shadow-sm sm:p-6 ${className}`} {...p} />
);
export const inputCls = "min-h-11 w-full rounded-xl bg-surface px-3 py-2.5 text-sm text-ink outline-none ring-1 ring-ink/10 transition placeholder:text-taupe focus:ring-2 focus:ring-violet/60";
const btn = "inline-flex h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-5 text-sm font-bold transition active:scale-[.98] disabled:pointer-events-none disabled:opacity-50";
export const Btn = ({ className = "", tone = "dark", ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: "dark" | "light" | "danger" }) => (
  <button type="button" className={`${btn} ${tone === "dark" ? "border border-white/15 bg-black text-white hover:border-white/40" : tone === "danger" ? "bg-[oklch(0.55_0.2_25)] text-white" : "bg-paper text-ink ring-1 ring-ink/10 hover:bg-surface"} ${className}`} {...p} />
);
export const Field = ({ label, hint, children }: { label: string; hint?: string | undefined; children: ReactNode }) => (
  <label className="block text-sm"><span className="mb-1.5 block font-semibold text-ink">{label}</span>{children}{hint && <span className="mt-1 block text-xs text-taupe">{hint}</span>}</label>
);
export const Chip = ({ children, tone = "plain" }: { children: ReactNode; tone?: "plain" | "good" | "warn" | "bad" }) => (
  <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold ${tone === "good" ? "bg-mint text-mint-ink" : tone === "warn" ? "bg-peach/60 text-ink" : tone === "bad" ? "bg-[oklch(0.93_0.05_25)] text-[oklch(0.45_0.17_25)]" : "bg-surface-deep text-ink"}`}>{children}</span>
);
export const PageTitle = ({ title, children }: { title: string; children?: ReactNode }) => (
  <div className="mb-5 flex flex-wrap items-end justify-between gap-3"><h1 className="text-2xl font-extrabold text-ink md:text-3xl">{title}</h1>{children && <div className="flex w-full flex-wrap gap-2 md:w-auto md:shrink-0">{children}</div>}</div>
);
export const Stat = ({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) => (
  <div className="rounded-2xl border border-ink/10 bg-paper p-5 shadow-sm"><p className="text-sm text-taupe">{label}</p><p className="mt-1 text-3xl font-extrabold">{value}</p>{hint && <p className="mt-1 text-xs text-taupe">{hint}</p>}</div>
);
export const Notice = ({ tone = "bad", children }: { tone?: "bad" | "good" | "warn"; children: ReactNode }) => (
  <p role={tone === "bad" ? "alert" : "status"} className={`rounded-xl px-4 py-3 text-sm ${tone === "bad" ? "bg-[oklch(0.95_0.04_25)] text-[oklch(0.42_0.17_25)]" : tone === "warn" ? "bg-amber-100 text-amber-950" : "bg-mint text-mint-ink"}`}>{children}</p>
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
            <input autoFocus type="password" autoComplete="current-password" className={inputCls} value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Your password" />
            {err && <Notice>{err}</Notice>}
            <div className="flex justify-end gap-2"><Btn tone="light" onClick={() => { ask.no(); setAsk(null); }}>Cancel</Btn><Btn type="submit" disabled={busy || !pw}>Continue</Btn></div>
          </form>
        </div>
      )}
    </ReauthCtx.Provider>
  );
}
