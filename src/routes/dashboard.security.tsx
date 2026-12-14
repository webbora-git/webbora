import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { changePassword, confirm2fa, mySessions, revokeSession, start2fa } from "@/dashboard/api/auth.functions";
import { disablePush, enablePush, pushState } from "@/dashboard/lib/push-client";
import { Btn, Card, Chip, Field, Notice, PageTitle, PasswordInput, inputCls, message, when } from "@/dashboard/components/ui";

export const Route = createFileRoute("/dashboard/security")({
  staticData: { sitemap: false }, component: Security });

function Security() {
  const { me } = Route.useRouteContext();
  const router = useRouter();
  const [pw, setPw] = useState({ current: "", next: "" }), [pwMsg, setPwMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [setup, setSetup] = useState<{ qr: string; secret: string } | null>(null), [code, setCode] = useState(""), [codes, setCodes] = useState<string[] | null>(null), [tfaErr, setTfaErr] = useState("");
  const [sessions, setSessions] = useState<Awaited<ReturnType<typeof mySessions>>>([]);
  const loadSessions = () => mySessions().then(setSessions).catch(() => undefined);
  useEffect(() => { void loadSessions(); }, []);
  return (
    <>
      <PageTitle title="Security" />
      {me!.needs2fa && !me!.twoFactor && <div className="mb-3"><Notice tone="warn">Your role should use two-factor sign-in. It is strongly recommended. Turn it on below when you are ready.</Notice></div>}
      {me!.mustChangePassword && <div className="mb-3"><Notice>You are using a temporary password. Choose your own below to continue.</Notice></div>}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <PushCard />
        <Card>
          <h2 className="text-lg font-medium">Two-factor sign-in</h2>
          <p className="mt-1 text-sm text-taupe">Use an authenticator app such as Google Authenticator or Authy.</p>
          {codes ? (
            <div className="mt-4 space-y-3">
              <Notice tone="good">Two-factor sign-in is on. Save these recovery codes somewhere safe; each works once if you lose your phone.</Notice>
              <ul className="grid grid-cols-2 gap-2 rounded-2xl bg-surface p-3 font-mono text-sm">{codes.map((c) => <li key={c} className="select-all">{c}</li>)}</ul>
              <Btn onClick={async () => { await router.invalidate(); await router.navigate({ to: "/dashboard" }); }}>I saved them</Btn>
            </div>
          ) : me!.twoFactor ? (
            <div className="mt-4"><Notice tone="good">Two-factor sign-in is on for your account.</Notice></div>
          ) : setup ? (
            <form className="mt-4 space-y-3" onSubmit={async (e) => { e.preventDefault(); setTfaErr(""); try { const r = await confirm2fa({ data: { code } }); setCodes(r.recoveryCodes); } catch (x) { setTfaErr(message(x)); } }}>
              <img src={setup.qr} alt="QR code to scan in your authenticator app" width={220} height={220} className="rounded-xl bg-always-light p-2" />
              <p className="break-all text-xs text-taupe">Or type this key: <span className="select-all font-mono">{setup.secret}</span></p>
              <Field label="Six-digit code from the app"><input className={inputCls} inputMode="numeric" value={code} onChange={(e) => setCode(e.target.value)} required /></Field>
              {tfaErr && <Notice>{tfaErr}</Notice>}
              <Btn type="submit">Turn on</Btn>
            </form>
          ) : (
            <div className="mt-4"><Btn onClick={async () => { setTfaErr(""); try { setSetup(await start2fa()); } catch (x) { setTfaErr(message(x)); } }}>Set up two-factor</Btn>{tfaErr && <div className="mt-3"><Notice>{tfaErr}</Notice></div>}</div>
          )}
        </Card>
        <Card>
          <h2 className="text-lg font-medium">Change password</h2>
          <form className="mt-4 space-y-3" onSubmit={async (e) => { e.preventDefault(); setPwMsg(null); try { await changePassword({ data: pw }); setPw({ current: "", next: "" }); setPwMsg({ ok: true, t: "Password changed. Other devices were signed out." }); await router.invalidate(); } catch (x) { setPwMsg({ ok: false, t: message(x) }); } }}>
            <Field label="Current password"><PasswordInput className={inputCls} autoComplete="current-password" required value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} /></Field>
            <Field label="New password" hint="At least 10 characters with a number."><PasswordInput className={inputCls} autoComplete="new-password" required value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} /></Field>
            {pwMsg && <Notice tone={pwMsg.ok ? "good" : "bad"}>{pwMsg.t}</Notice>}
            <Btn type="submit">Change password</Btn>
          </form>
        </Card>
        <Card className="lg:col-span-2">
          <h2 className="text-lg font-medium">Where you are signed in</h2>
          <ul className="mt-3 divide-y divide-ink/5">
            {sessions.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                <div className="min-w-0 flex-1"><p className="truncate">{s.ua || "Unknown device"} {s.current && <Chip tone="good">This device</Chip>}</p><p className="text-xs text-taupe">{when(s.createdAt)}{s.ip && ` · ${s.ip}`}</p></div>
                {!s.current && <Btn tone="light" onClick={async () => { await revokeSession({ data: { id: s.id } }); await loadSessions(); }}>Sign out</Btn>}
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}

function PushCard() {
  const [st, setSt] = useState<"loading" | "unsupported" | "blocked" | "on" | "off">("loading"), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  useEffect(() => { void pushState().then(setSt).catch(() => setSt("unsupported")); }, []);
  const label = { loading: "Checking…", unsupported: "This browser cannot show notifications. On an iPhone, add the dashboard to the Home Screen first.", blocked: "Blocked in this browser. Allow notifications for this site in the browser settings, then come back.", on: "On for this device.", off: "Off for this device." }[st];
  return (
    <Card>
      <h2 className="text-lg font-medium">Notifications on this device</h2>
      <p className="mt-1 text-sm text-taupe">Get an alert on your phone or computer when something needs you: a message, a contract, a renewal. It is the same alert you see under Notifications, with the text kept short.</p>
      <p className="mt-3 text-sm" role="status">{label}</p>
      {err && <div className="mt-2"><Notice>{err}</Notice></div>}
      {(st === "on" || st === "off") && <div className="mt-3"><Btn disabled={busy} tone={st === "on" ? "light" : "dark"} onClick={async () => { setBusy(true); setErr(""); try { if (st === "on") await disablePush(); else await enablePush(); setSt(await pushState()); } catch (e) { setErr(message(e)); } finally { setBusy(false); } }}>{st === "on" ? "Turn off" : "Turn on notifications"}</Btn></div>}
    </Card>
  );
}
