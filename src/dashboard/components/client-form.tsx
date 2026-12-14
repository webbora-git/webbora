import { useState } from "react";
import { Select } from "@/dashboard/components/overlay";
import { Btn, Field, Notice, inputCls, message } from "./ui";

export type ClientValues = { id?: string; name: string; kind: "company" | "individual"; status: "lead" | "active" | "paused" | "closed"; email: string; phone: string; address: string; website: string; regNo: string; kraPin: string; industry: string; assignedTo: string[] };
export const EMPTY_CLIENT: ClientValues = { name: "", kind: "company", status: "lead", email: "", phone: "", address: "", website: "", regNo: "", kraPin: "", industry: "", assignedTo: [] };
export const statusTone = (s: string) => (s === "active" ? "good" : s === "lead" ? "warn" : s === "closed" ? "bad" : "plain") as "good" | "warn" | "bad" | "plain";

export function ClientForm({ initial, people, submitLabel, onSave }: { initial: ClientValues; people: { id: string; name: string }[]; submitLabel: string; onSave: (v: ClientValues) => Promise<void> }) {
  const [v, setV] = useState(initial), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const set = <K extends keyof ClientValues>(k: K, x: ClientValues[K]) => setV((o) => ({ ...o, [k]: x }));
  return (
    <form className="grid gap-4 sm:grid-cols-2" onSubmit={async (e) => { e.preventDefault(); setBusy(true); setErr(""); try { await onSave(v); } catch (x) { setErr(message(x)); } finally { setBusy(false); } }}>
      <Field label="Name"><input className={inputCls} required value={v.name} onChange={(e) => set("name", e.target.value)} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Type"><Select className={inputCls} value={v.kind} onChange={(e) => set("kind", e.target.value as ClientValues["kind"])}><option value="company">Company</option><option value="individual">Individual</option></Select></Field>
        <Field label="Status"><Select className={inputCls} value={v.status} onChange={(e) => set("status", e.target.value as ClientValues["status"])}>{["lead", "active", "paused", "closed"].map((s) => <option key={s} value={s}>{s[0]!.toUpperCase() + s.slice(1)}</option>)}</Select></Field>
      </div>
      <Field label="Email"><input className={inputCls} type="email" value={v.email} onChange={(e) => set("email", e.target.value)} /></Field>
      <Field label="Phone"><input className={inputCls} value={v.phone} onChange={(e) => set("phone", e.target.value)} placeholder="+254 7…" /></Field>
      <Field label="Website"><input className={inputCls} value={v.website} onChange={(e) => set("website", e.target.value)} placeholder="example.co.ke" /></Field>
      <Field label="Address"><input className={inputCls} value={v.address} onChange={(e) => set("address", e.target.value)} /></Field>
      {v.kind === "company" && (
        <>
          <Field label="Registration number" hint="Optional. Business registration or certificate number."><input className={inputCls} value={v.regNo} onChange={(e) => set("regNo", e.target.value)} /></Field>
          <Field label="KRA PIN" hint="Optional."><input className={inputCls} value={v.kraPin} maxLength={20} onChange={(e) => set("kraPin", e.target.value.toUpperCase())} placeholder="A000000000Z" /></Field>
          <Field label="Industry" hint="For example fintech, retail, logistics."><input className={inputCls} value={v.industry} onChange={(e) => set("industry", e.target.value)} /></Field>
        </>
      )}
      {people.length > 0 && (
        <fieldset className="sm:col-span-2"><legend className="mb-1.5 text-sm font-medium">Looked after by</legend>
          <div className="flex flex-wrap gap-2">{people.map((p) => { const on = v.assignedTo.includes(p.id); return <button type="button" key={p.id} aria-pressed={on} onClick={() => set("assignedTo", on ? v.assignedTo.filter((x) => x !== p.id) : [...v.assignedTo, p.id])} className={`rounded-full px-3.5 py-2 text-sm ring-1 transition ${on ? "bg-ink text-cream ring-ink" : "bg-surface ring-ink/10"}`}>{p.name}</button>; })}</div>
        </fieldset>
      )}
      {err && <div className="sm:col-span-2"><Notice>{err}</Notice></div>}
      <div className="sm:col-span-2"><Btn type="submit" disabled={busy}>{submitLabel}</Btn></div>
    </form>
  );
}
