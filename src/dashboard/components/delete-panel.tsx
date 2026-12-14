import { useState } from "react";
import { confirmDelete, nameDelete, requestDelete } from "../api/delete.functions";
import { Btn, Card, Field, Notice, PasswordInput, inputCls, message } from "./ui";

const WORD = { contract: "contract", client: "client", invoice: "draft invoice" } as const;

/** Three steps: ask, type the exact name, confirm with your password. */
export function DeletePanel({ kind, recordId, name, setErr, onGone }: { kind: keyof typeof WORD; recordId: string; name: string; setErr: (s: string) => void; onGone: () => unknown }) {
  const [step, setStep] = useState(0), [rid, setRid] = useState(""), [typed, setTyped] = useState(""), [pw, setPw] = useState(""), [local, setLocal] = useState("");
  const run = async (fn: () => Promise<void>) => { setErr(""); setLocal(""); try { await fn(); } catch (x) { setLocal(message(x)); } };
  if (step === 0) return <div className="mt-6 grid gap-3 print:hidden">{local && <Notice>{local}</Notice>}<div><Btn tone="danger" onClick={() => void run(async () => { const r = await requestDelete({ data: { kind, recordId } }); setRid(r.requestId); setStep(1); })}>Delete this {WORD[kind]}…</Btn></div></div>;
  return (
    <Card className="mt-6 print:hidden">
      <h2 className="text-lg font-medium">Delete this {WORD[kind]}</h2>
      <p className="mt-1 text-sm text-taupe">This cannot be undone. Step {step} of 2 remaining. The request expires in 10 minutes.</p>
      {local && <div className="mt-3"><Notice>{local}</Notice></div>}
      {step === 1 ? (
        <form className="mt-3 grid gap-3" onSubmit={(e) => { e.preventDefault(); void run(async () => { await nameDelete({ data: { requestId: rid, typed } }); setStep(2); }); }}>
          <Field label="Type the name exactly" hint={name}><input className={inputCls} required value={typed} onChange={(e) => setTyped(e.target.value)} /></Field>
          <div className="flex gap-2"><Btn type="submit" tone="danger">Continue</Btn><Btn tone="light" type="button" onClick={() => setStep(0)}>Cancel</Btn></div>
        </form>
      ) : (
        <form className="mt-3 grid gap-3" onSubmit={(e) => { e.preventDefault(); void run(async () => { await confirmDelete({ data: { requestId: rid, password: pw } }); await onGone(); }); }}>
          <Field label="Your password"><PasswordInput className={inputCls} required autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
          <div className="flex gap-2"><Btn type="submit" tone="danger">Delete for good</Btn><Btn tone="light" type="button" onClick={() => setStep(0)}>Cancel</Btn></div>
        </form>
      )}
    </Card>
  );
}
