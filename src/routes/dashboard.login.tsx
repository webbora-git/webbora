import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { BRAND } from "@/lib/brand";
import { useState } from "react";
import { login, setupOwner } from "@/dashboard/api/auth.functions";
import { Btn, Card, Field, Notice, PasswordInput, inputCls, message } from "@/dashboard/components/ui";

export const Route = createFileRoute("/dashboard/login")({
  staticData: { sitemap: false },
  validateSearch: (s: Record<string, unknown>): { redirect?: string | undefined } => ({ redirect: typeof s["redirect"] === "string" ? s["redirect"] : undefined }),
  component: Login });
/** Only paths inside the dashboard are followed, so a sign-in link cannot send someone to another site. */
const safeRedirect = (r?: string) => (r && /^\/dashboard\/[A-Za-z0-9/_-]*$/.test(r) && !r.includes("//") ? r : "/dashboard");

function Login() {
  const { needsSetup } = Route.useRouteContext();
  const nav = useNavigate(), { redirect: back } = Route.useSearch();
  const [f, set] = useState({ name: "", email: "", password: "", code: "" });
  const [needCode, setNeedCode] = useState(false), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const submit = async () => {
    setBusy(true); setErr("");
    try {
      if (needsSetup) await setupOwner({ data: { name: f.name, email: f.email, password: f.password } });
      else {
        const r = await login({ data: { email: f.email, password: f.password, ...(f.code ? { code: f.code } : {}) } });
        if ("needCode" in r) { setNeedCode(true); setBusy(false); return; }
      }
      await nav({ to: safeRedirect(back) });
    } catch (e) { setErr(message(e)); } finally { setBusy(false); }
  };
  return (
    <main className="grid min-h-screen place-items-center bg-surface px-4 py-10 text-ink">
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center justify-center gap-3">
          <svg viewBox="0 0 32 32" aria-hidden="true" className="h-10 w-10"><rect width="32" height="32" rx="9" className="fill-foreground" /><path d="M8 11l3.6 10L16 13.5 20.4 21 24 11" fill="none" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="stroke-card" /></svg>
          <span className="text-xl font-medium">{BRAND}</span>
        </div>
        <Card>
          <h1 className="text-center font-display text-3xl font-medium tracking-[-0.035em]">{needsSetup ? "Create the owner account" : "Sign in"}</h1>
          <p className="mt-2 text-center text-sm text-taupe">{needsSetup ? "This is the first account. It can add everyone else." : "Team members and clients sign in here."}</p>
          <form className="mt-5 space-y-4" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
            {needsSetup && <Field label="Your name"><input className={inputCls} value={f.name} onChange={(e) => set({ ...f, name: e.target.value })} autoComplete="name" required /></Field>}
            <Field label="Email"><input className={inputCls} type="email" value={f.email} onChange={(e) => set({ ...f, email: e.target.value })} autoComplete="username" required /></Field>
            <Field label="Password" hint={needsSetup ? "At least 10 characters with a number." : undefined}><PasswordInput className={inputCls} value={f.password} onChange={(e) => set({ ...f, password: e.target.value })} autoComplete={needsSetup ? "new-password" : "current-password"} required /></Field>
            {needCode && <Field label="Six-digit code" hint="From your authenticator app, or a recovery code."><input className={inputCls} inputMode="numeric" autoFocus value={f.code} onChange={(e) => set({ ...f, code: e.target.value })} autoComplete="one-time-code" required /></Field>}
            {err && <Notice>{err}</Notice>}
            <Btn type="submit" className="w-full py-3" disabled={busy}>{busy ? "One moment…" : needsSetup ? "Create account" : needCode ? "Verify and sign in" : "Sign in"}</Btn>
          </form>
        </Card>
      </div>
    </main>
  );
}
