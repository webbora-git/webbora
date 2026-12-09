import { createFileRoute, redirect, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { getSettings, saveSettings } from "@/dashboard/api/admin.functions";
import { Btn, Card, Field, Notice, PageTitle, inputCls, message, useReauth } from "@/dashboard/components/ui";

export const Route = createFileRoute("/dashboard/settings")({
  staticData: { sitemap: false },
  beforeLoad: ({ context }) => { if (!context.me?.caps.includes("settings.manage")) throw redirect({ to: "/dashboard" }); }, loader: () => getSettings(), component: SettingsPage });

function SettingsPage() {
  const s = Route.useLoaderData();
  const router = useRouter(), run = useReauth();
  const [f, setF] = useState({ orgName: s.orgName, currency: s.currency, offsets: s.reminderOffsets.join(", ") });
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const submit = async () => {
    const offsets = f.offsets.split(/[,\s]+/).filter(Boolean).map(Number);
    if (offsets.some((n) => !Number.isInteger(n) || n < 1 || n > 365)) return setMsg({ ok: false, t: "Reminder days must be whole numbers from 1 to 365." });
    try { await run(() => saveSettings({ data: { orgName: f.orgName, currency: f.currency, reminderOffsets: offsets } })); await router.invalidate(); setMsg({ ok: true, t: "Settings saved." }); } catch (e) { setMsg({ ok: false, t: message(e) }); }
  };
  return (
    <>
      <PageTitle title="Settings" />
      <Card className="max-w-2xl">
        <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
          <Field label="Business name"><input className={inputCls} required value={f.orgName} onChange={(e) => setF({ ...f, orgName: e.target.value })} /></Field>
          <Field label="Currency code" hint="Every amount stores this code. KES for now."><input className={`${inputCls} max-w-[10rem] uppercase`} required maxLength={3} value={f.currency} onChange={(e) => setF({ ...f, currency: e.target.value })} /></Field>
          <Field label="Renewal reminders, days before expiry" hint="Used by the reminder engine for domains, hosting and fees. Default: 90, 30, 7, 1."><input className={inputCls} value={f.offsets} onChange={(e) => setF({ ...f, offsets: e.target.value })} /></Field>
          {msg && <Notice tone={msg.ok ? "good" : "bad"}>{msg.t}</Notice>}
          <Btn type="submit">Save settings</Btn>
        </form>
      </Card>
    </>
  );
}
