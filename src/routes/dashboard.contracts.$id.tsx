import { createFileRoute, Link, redirect, useRouter } from "@tanstack/react-router";
import { Select } from "@/dashboard/components/overlay";
import { useRef, useState } from "react";
import { addComment, getContract, revokeContractShare, saveContract, shareContractLink, supersedeContract, sendContract, signContract, updatePhase, withdrawContract } from "@/dashboard/api/contracts.functions";
import { FEE_KINDS, PHASE_STATUS, newPhaseId, phaseTotal } from "@/dashboard/lib/contracts";
import { formatKes, parseKes, toInput } from "@/dashboard/lib/money";
import { niceDate } from "@/dashboard/components/renewal-bits";
import { Btn, Card, Chip, Field, Notice, inputCls, message, useReauth, when } from "@/dashboard/components/ui";
import { DeletePanel } from "@/dashboard/components/delete-panel";
import { StatusChip } from "./dashboard.contracts.index";

export const Route = createFileRoute("/dashboard/contracts/$id")({
  staticData: { sitemap: false },
  beforeLoad: ({ context }) => { const m = context.me; if (!m || !(m.caps.includes("contracts.view") || m.role === "client_owner")) throw redirect({ to: "/dashboard" }); },
  loader: ({ params }) => getContract({ data: { id: params.id } }),
  errorComponent: ({ error }) => <Card><Notice>{message(error)}</Notice><div className="mt-3"><Link to="/dashboard/contracts" className="text-sm text-violet">Back to contracts</Link></div></Card>,
  component: ContractPage,
});

type C = Awaited<ReturnType<typeof getContract>>["contract"];
type Can = Awaited<ReturnType<typeof getContract>>["can"];

function ContractPage() {
  const { contract: c, can, signerName, share } = Route.useLoaderData();
  const router = useRouter(), reauth = useReauth();
  const [err, setErr] = useState(""), [note, setNote] = useState("");
  const link = typeof window === "undefined" ? "" : `${window.location.origin}/dashboard/contracts/${c.id}`;
  const act = async (fn: () => Promise<unknown>, ok = "") => { setErr(""); setNote(""); try { await fn(); setNote(ok); await router.invalidate(); } catch (e) { setErr(message(e)); } };
  return (
    <>
      <Link to="/dashboard/contracts" className="mb-3 inline-block text-sm text-violet print:hidden">← All contracts</Link>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0"><h1 className="text-2xl font-extrabold md:text-3xl">{c.title}</h1><p className="mt-1 text-sm text-taupe">{c.clientName} · {formatKes(c.total)}</p></div>
        <div className="flex items-center gap-2 print:hidden"><StatusChip status={c.status} /><Btn tone="light" onClick={() => window.print()}>Print</Btn></div>
      </div>
      {err && <div className="mb-3"><Notice>{err}</Notice></div>}
      {note && <div className="mb-3"><Notice tone="good">{note}</Notice></div>}
      {can.edit ? <Editor c={c} onSaved={() => router.invalidate()} setErr={setErr} /> : <Document c={c} />}
      {c.status === "draft" && can.send && (
        <Card className="mt-3 print:hidden"><h2 className="text-lg font-medium">Send to the client</h2><p className="mt-1 text-sm text-taupe">Save your changes first. Sending locks the wording, signs for Webbora, and tells the client in their dashboard.</p><div className="mt-3"><Btn onClick={() => void act(() => sendContract({ data: { id: c.id } }), "Sent. Now share the link below with the client.")}>Send contract</Btn></div></Card>
      )}
      {c.status === "sent" && can.withdraw && (
        <Card className="mt-3 print:hidden">
          <h2 className="text-lg font-medium">Waiting for the client to sign</h2>
          <p className="mt-1 text-sm text-taupe">Send the client this link along with their sign-in details. They will be asked to sign in, then taken straight to the contract.</p>
          <div className="mt-3 flex flex-wrap items-center gap-2"><input readOnly aria-label="Contract link" className={`${inputCls} sm:max-w-md`} value={link} onFocus={(e) => e.currentTarget.select()} /><Btn tone="light" onClick={() => void navigator.clipboard?.writeText(link).then(() => setNote("Link copied."))}>Copy link</Btn><Btn tone="light" onClick={() => void act(() => withdrawContract({ data: { id: c.id } }), "Withdrawn. You can edit it again.")}>Withdraw to edit</Btn></div>
        </Card>
      )}
      {can.send || can.withdraw || can.edit ? <SharePanel id={c.id} title={c.title} share={share} setErr={setErr} onDone={() => router.invalidate()} /> : null}
      {can.sign && <SignPanel c={c} defaultName={signerName} onDone={() => router.invalidate()} setErr={setErr} />}
      {c.signature && <SignedBlock c={c} />}
      {c.status === "superseded" && <Card className="mt-3"><p className="text-sm">This contract was replaced. {c.supersededReason}</p></Card>}
      {(can.comment || c.comments.length > 0) && <Comments c={c} can={can} setErr={setErr} onDone={() => router.invalidate()} />}
      {can.supersede && <Supersede c={c} run={(reason) => act(() => reauth(() => supersedeContract({ data: { id: c.id, reason } })), "Marked as replaced.")} />}
      {can.delete && <DeletePanel kind="contract" recordId={c.id} name={c.title} setErr={setErr} onGone={() => router.navigate({ to: "/dashboard/contracts" })} />}
      {c.status === "signed" && <Progress c={c} can={can} setErr={setErr} onDone={() => router.invalidate()} />}
    </>
  );
}

/** The contract as the client reads it. */
function Document({ c }: { c: C }) {
  return (
    <Card>
      <p className="text-sm text-taupe">Between <b className="font-medium text-ink">Webbora</b> and <b className="font-medium text-ink">{c.party.name}</b>{c.party.address ? `, ${c.party.address}` : ""}.</p>
      {c.scope.length > 0 && <><h2 className="mb-1 mt-5 text-lg font-medium">What is included</h2><ul className="list-disc space-y-1 pl-5 text-sm">{c.scope.map((s, i) => <li key={i}>{s}</li>)}</ul></>}
      <h2 className="mb-2 mt-5 text-lg font-medium">Phases and payments</h2>
      <ol className="divide-y divide-ink/5">
        {c.phases.map((p) => (
          <li key={p.id} className="py-3 text-sm"><div className="flex flex-wrap items-baseline justify-between gap-x-4"><b className="font-medium">{p.name}</b><span className="font-semibold tabular-nums">{formatKes(p.amount)}</span></div>{p.dueOn && <p className="mt-0.5 text-xs font-semibold">Due {new Date(`${p.dueOn}T00:00:00`).toLocaleDateString("en-KE", { dateStyle: "medium" })}</p>}<p className="mt-1 text-taupe">{p.description}</p></li>
        ))}
      </ol>
      <p className="mt-2 flex justify-between border-t border-ink/10 pt-3 text-sm font-bold tabular-nums"><span>Total</span><span>{formatKes(c.total)}</span></p>
      {c.fees.length > 0 && <><h2 className="mb-2 mt-5 text-lg font-medium">Management and other fees</h2><ul className="divide-y divide-ink/5">{c.fees.map((f) => <li key={f.id} className="flex flex-wrap items-baseline justify-between gap-x-4 py-2.5 text-sm"><span>{f.label} <span className="text-taupe">{FEE_KINDS[f.kind]}</span></span><span className="font-semibold tabular-nums">{formatKes(f.amount)}</span></li>)}</ul></>}
      {c.terms.map((t, i) => <div key={i} className="mt-5"><h2 className="text-base font-medium">{t.heading}</h2><p className="mt-1 whitespace-pre-wrap text-sm text-taupe">{t.body}</p></div>)}
    </Card>
  );
}

const kes = (s: string) => parseKes(s);

function Editor({ c, onSaved, setErr }: { c: C; onSaved: () => unknown; setErr: (s: string) => void }) {
  const [title, setTitle] = useState(c.title), [name, setName] = useState(c.party.name), [address, setAddress] = useState(c.party.address);
  const [scope, setScope] = useState(c.scope.join("\n"));
  const [phases, setPhases] = useState(c.phases.map((p) => ({ id: p.id, name: p.name, description: p.description, amount: toInput(p.amount), dueOn: p.dueOn ?? "" })));
  const [fees, setFees] = useState(c.fees.map((f) => ({ id: f.id, label: f.label, kind: f.kind, amount: toInput(f.amount) })));
  const [terms, setTerms] = useState(c.terms.map((t) => ({ ...t })));
  const [busy, setBusy] = useState(false), [ok, setOk] = useState("");
  const total = phaseTotal(phases.map((p) => ({ amount: kes(p.amount) ?? 0 })));
  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(""); setOk("");
    const ph = phases.map((p) => ({ ...p, amount: kes(p.amount) })), fe = fees.map((f) => ({ ...f, amount: kes(f.amount) }));
    if (ph.some((p) => p.amount === null) || fe.some((f) => f.amount === null)) { setErr("Type every amount in KES, for example 12,500 or 12500.50."); return; }
    setBusy(true);
    try {
      await saveContract({ data: { id: c.id, body: { title, package: c.package, party: { name, address }, scope: scope.split("\n").map((s) => s.trim()).filter(Boolean), phases: ph.map((p) => ({ ...p, amount: p.amount as number })), fees: fe.map((f) => ({ ...f, amount: f.amount as number })), terms } } });
      setOk("Saved."); await onSaved();
    } catch (x) { setErr(message(x)); } finally { setBusy(false); }
  };
  const pset = (i: number, p: Partial<(typeof phases)[number]>) => setPhases(phases.map((x, j) => (j === i ? { ...x, ...p } : x)));
  const fset = (i: number, p: Partial<(typeof fees)[number]>) => setFees(fees.map((x, j) => (j === i ? { ...x, ...p } : x)));
  const quick = (label: string, kind: "once" | "monthly" | "yearly") => setFees([...fees, { id: newPhaseId(), label, kind, amount: "" }]);
  return (
    <form className="grid gap-3" onSubmit={save}>
      <Card className="grid gap-4 sm:grid-cols-2">
        <Field label="Contract title"><input className={inputCls} required value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
        <Field label="Client name on the contract"><input className={inputCls} required value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <div className="sm:col-span-2"><Field label="Client address" hint="Optional."><input className={inputCls} value={address} onChange={(e) => setAddress(e.target.value)} /></Field></div>
        <div className="sm:col-span-2"><Field label="What is included" hint="One item per line."><textarea className={inputCls} rows={6} value={scope} onChange={(e) => setScope(e.target.value)} /></Field></div>
      </Card>
      <Card>
        <h2 className="text-lg font-medium">Phases and payments</h2>
        <p className="mb-3 mt-1 text-sm text-taupe">Each amount falls due when that phase is done. The first payment comes after phase 1.</p>
        <div className="grid gap-3">
          {phases.map((p, i) => (
            <div key={p.id} className="grid gap-2 rounded-xl bg-surface p-3 sm:grid-cols-[1fr_11rem_10rem_auto]">
              <input aria-label={`Phase ${i + 1} name`} className={inputCls} required value={p.name} onChange={(e) => pset(i, { name: e.target.value })} />
              <input aria-label={`Phase ${i + 1} amount in KES`} className={inputCls} inputMode="decimal" required placeholder="Amount in KES" value={p.amount} onChange={(e) => pset(i, { amount: e.target.value })} />
              <input aria-label={`Phase ${i + 1} due date`} type="date" className={inputCls} value={p.dueOn} onChange={(e) => pset(i, { dueOn: e.target.value })} />
              {phases.length > 1 && <Btn tone="light" type="button" onClick={() => setPhases(phases.filter((_, j) => j !== i))}>Remove</Btn>}
              <textarea aria-label={`Phase ${i + 1} description`} className={`${inputCls} sm:col-span-4`} rows={2} value={p.description} onChange={(e) => pset(i, { description: e.target.value })} />
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3"><Btn tone="light" type="button" onClick={() => setPhases([...phases, { id: newPhaseId(), name: `Phase ${phases.length + 1}`, description: "", amount: "", dueOn: "" }])}>Add phase</Btn><p className="text-lg font-bold tabular-nums" aria-live="polite">Total {formatKes(total)}</p></div>
      </Card>
      <Card>
        <h2 className="text-lg font-medium">Management and other fees</h2>
        <p className="mb-3 mt-1 text-sm text-taupe">Charged one time or on repeat, on top of the phases. Leave empty if there are none.</p>
        <div className="grid gap-3">
          {fees.map((f, i) => (
            <div key={f.id} className="grid gap-2 rounded-xl bg-surface p-3 sm:grid-cols-[1fr_10rem_10rem_auto]">
              <input aria-label={`Fee ${i + 1} label`} className={inputCls} required value={f.label} onChange={(e) => fset(i, { label: e.target.value })} />
              <Select aria-label={`Fee ${i + 1} how often`} className={inputCls} value={f.kind} onChange={(e) => fset(i, { kind: e.target.value as typeof f.kind })}>{Object.entries(FEE_KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select>
              <input aria-label={`Fee ${i + 1} amount in KES`} className={inputCls} inputMode="decimal" required placeholder="Amount in KES" value={f.amount} onChange={(e) => fset(i, { amount: e.target.value })} />
              <Btn tone="light" type="button" onClick={() => setFees(fees.filter((_, j) => j !== i))}>Remove</Btn>
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2"><Btn tone="light" type="button" onClick={() => quick("Website management", "monthly")}>Add monthly management</Btn><Btn tone="light" type="button" onClick={() => quick("Hosting and domain", "yearly")}>Add yearly hosting</Btn><Btn tone="light" type="button" onClick={() => quick("Setup fee", "once")}>Add one-time fee</Btn></div>
      </Card>
      <Card>
        <h2 className="mb-3 text-lg font-medium">Terms</h2>
        <div className="grid gap-3">
          {terms.map((t, i) => (
            <div key={i} className="grid gap-2 rounded-xl bg-surface p-3">
              <input aria-label={`Term ${i + 1} heading`} className={inputCls} required value={t.heading} onChange={(e) => setTerms(terms.map((x, j) => (j === i ? { ...x, heading: e.target.value } : x)))} />
              <textarea aria-label={`Term ${i + 1} text`} className={inputCls} rows={3} required value={t.body} onChange={(e) => setTerms(terms.map((x, j) => (j === i ? { ...x, body: e.target.value } : x)))} />
              <div><Btn tone="light" type="button" onClick={() => setTerms(terms.filter((_, j) => j !== i))}>Remove term</Btn></div>
            </div>
          ))}
        </div>
        <div className="mt-3"><Btn tone="light" type="button" onClick={() => setTerms([...terms, { heading: "New term", body: "" }])}>Add term</Btn></div>
      </Card>
      <div className="flex flex-wrap items-center gap-3"><Btn type="submit" disabled={busy}>{busy ? "Saving…" : "Save changes"}</Btn>{ok && <span className="text-sm text-taupe" role="status">{ok}</span>}</div>
    </form>
  );
}

/** Smart sign: type your name, optionally draw it, tick to agree. The server records who, when and from where, and a fingerprint of the exact wording. */
function SignPanel({ c, defaultName, onDone, setErr }: { c: C; defaultName: string; onDone: () => unknown; setErr: (s: string) => void }) {
  const [name, setName] = useState(defaultName), [agree, setAgree] = useState(false), [busy, setBusy] = useState(false), [drawn, setDrawn] = useState(false);
  const cv = useRef<HTMLCanvasElement>(null), down = useRef(false);
  const pos = (e: React.PointerEvent) => { const r = cv.current!.getBoundingClientRect(); return [((e.clientX - r.left) * cv.current!.width) / r.width, ((e.clientY - r.top) * cv.current!.height) / r.height] as const; };
  const start = (e: React.PointerEvent) => { const x = cv.current!.getContext("2d")!, [px, py] = pos(e); down.current = true; cv.current!.setPointerCapture(e.pointerId); x.lineWidth = 3; x.lineCap = "round"; x.strokeStyle = getComputedStyle(cv.current!).getPropertyValue("--scrim-c").trim() || "currentColor"; x.beginPath(); x.moveTo(px, py); };
  const move = (e: React.PointerEvent) => { if (!down.current) return; const x = cv.current!.getContext("2d")!, [px, py] = pos(e); x.lineTo(px, py); x.stroke(); setDrawn(true); };
  const clear = () => { cv.current!.getContext("2d")!.clearRect(0, 0, 400, 140); setDrawn(false); };
  const sign = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(""); setBusy(true);
    try { await signContract({ data: { id: c.id, name, agree: true as const, ...(drawn ? { image: cv.current!.toDataURL("image/png") } : {}) } }); await onDone(); } catch (x) { setErr(message(x)); } finally { setBusy(false); }
  };
  return (
    <Card className="mt-3 print:hidden">
      <h2 className="text-lg font-medium">Sign this contract</h2>
      <p className="mt-1 text-sm text-taupe">Read it above first. Signing is final: it is saved with your name, the time and a fingerprint of this exact wording, and both sides keep a copy.</p>
      <form className="mt-4 grid gap-4" onSubmit={sign}>
        <Field label="Type your full name"><input className={inputCls} required minLength={2} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /></Field>
        <div>
          <p className="mb-1 text-sm font-semibold">Draw your signature <span className="font-normal text-taupe">(optional)</span></p>
          <canvas ref={cv} width={400} height={140} aria-label="Signature pad" className="w-full max-w-md touch-none rounded-xl bg-always-light ring-1 ring-ink/10" onPointerDown={start} onPointerMove={move} onPointerUp={() => { down.current = false; }} onPointerCancel={() => { down.current = false; }} />
          <div className="mt-2"><Btn tone="light" type="button" onClick={clear}>Clear</Btn></div>
        </div>
        <label className="flex items-start gap-3 text-sm"><input type="checkbox" className="mt-1 h-4 w-4" checked={agree} onChange={(e) => setAgree(e.target.checked)} /><span>I have read this contract and agree to it for {c.party.name}.</span></label>
        <div><Btn type="submit" disabled={busy || !agree || name.trim().length < 2}>{busy ? "Signing…" : "Sign contract"}</Btn></div>
      </form>
    </Card>
  );
}

function SignedBlock({ c }: { c: C }) {
  const s = c.signature!;
  return (
    <Card className="mt-3">
      <h2 className="text-lg font-medium">Signatures</h2>
      <div className="mt-3 grid gap-4 text-sm sm:grid-cols-2">
        <div><p className="text-taupe">For Webbora</p><p className="mt-1 font-display text-2xl italic">{c.company?.name}</p><p className="text-taupe">{c.company ? when(c.company.at) : ""}</p></div>
        <div><p className="text-taupe">For {c.party.name}</p>{s.image && <img src={s.image} alt={`Drawn signature of ${s.name}`} className="mt-1 h-16 rounded-lg bg-always-light px-2" />}<p className="mt-1 font-display text-2xl italic">{s.name}</p><p className="text-taupe">{when(s.at)}</p></div>
      </div>
      <p className="mt-4 break-all text-xs text-taupe">Fingerprint {s.hash} · {s.intact ? "The wording is unchanged since signing." : "The wording no longer matches what was signed."}</p>
    </Card>
  );
}

function Progress({ c, can, setErr, onDone }: { c: C; can: Can; setErr: (s: string) => void; onDone: () => unknown }) {
  return (
    <Card className="mt-3 print:hidden">
      <h2 className="mb-1 text-lg font-medium">Progress</h2>
      <p className="mb-3 text-sm text-taupe">{can.client ? "Follow each phase here. You are told in your notifications when something changes." : "Updating a phase tells the client. Finishing a phase drafts its invoice."}</p>
      <ol className="grid gap-3">{c.phases.map((p) => <PhaseRow key={p.id} c={c} p={p} edit={can.progress} setErr={setErr} onDone={onDone} />)}</ol>
    </Card>
  );
}
function PhaseRow({ c, p, edit, setErr, onDone }: { c: C; p: C["phases"][number]; edit: boolean; setErr: (s: string) => void; onDone: () => unknown }) {
  const [status, setStatus] = useState(p.status), [progress, setProgress] = useState(String(p.progress)), [liveUrl, setLiveUrl] = useState(p.liveUrl), [note, setNote] = useState(p.note), [busy, setBusy] = useState(false);
  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(""); setBusy(true);
    try { await updatePhase({ data: { id: c.id, phaseId: p.id, status, progress: Math.max(0, Math.min(100, Math.round(Number(progress) || 0))), liveUrl, note } }); await onDone(); } catch (x) { setErr(message(x)); } finally { setBusy(false); }
  };
  return (
    <li className="rounded-xl bg-surface p-4 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2"><b className="font-medium">{p.name}</b><span className="flex items-center gap-2"><span className="tabular-nums text-taupe">{formatKes(p.amount)}</span><Chip tone={p.status === "done" ? "good" : p.status === "in_progress" ? "warn" : "plain"}>{PHASE_STATUS[p.status]}</Chip></span></div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-ink/10" role="progressbar" aria-valuenow={p.progress} aria-valuemin={0} aria-valuemax={100} aria-label={`${p.name} progress`}><div className="h-full rounded-full bg-violet" style={{ width: `${p.progress}%` }} /></div>
      <p className="mt-1 text-taupe">{p.progress}% complete{p.doneOn ? ` · done ${niceDate(p.doneOn)}` : ""}</p>
      {p.liveUrl && <p className="mt-1"><a href={p.liveUrl} target="_blank" rel="noreferrer" className="font-medium text-violet underline">Open the live link</a></p>}
      {p.note && <p className="mt-1 whitespace-pre-wrap text-taupe">{p.note}</p>}
      {edit && (
        <form className="mt-3 grid gap-2 border-t border-ink/10 pt-3 sm:grid-cols-3" onSubmit={save}>
          <Field label="Status"><Select className={inputCls} value={status} onChange={(e) => setStatus(e.target.value as typeof status)}>{Object.entries(PHASE_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select></Field>
          <Field label="Percent done"><input className={inputCls} inputMode="numeric" value={status === "done" ? "100" : progress} disabled={status !== "in_progress"} onChange={(e) => setProgress(e.target.value)} /></Field>
          <Field label="Live link" hint="Preview or finished site."><input className={inputCls} value={liveUrl} onChange={(e) => setLiveUrl(e.target.value)} /></Field>
          <div className="sm:col-span-3"><Field label="Note for the client"><input className={inputCls} maxLength={400} value={note} onChange={(e) => setNote(e.target.value)} /></Field></div>
          <div className="sm:col-span-3"><Btn type="submit" disabled={busy}>{busy ? "Saving…" : "Save and tell the client"}</Btn></div>
        </form>
      )}
    </li>
  );
}


function Comments({ c, can, setErr, onDone }: { c: C; can: Can; setErr: (s: string) => void; onDone: () => unknown }) {
  const [text, setText] = useState(""), [name, setName] = useState(c.party.name), [address, setAddress] = useState(c.party.address), [fix, setFix] = useState(false), [busy, setBusy] = useState(false);
  const send = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(""); setBusy(true);
    try { await addComment({ data: { id: c.id, text, ...(fix ? { party: { name, address } } : {}) } }); setText(""); setFix(false); await onDone(); } catch (x) { setErr(message(x)); } finally { setBusy(false); }
  };
  return (
    <Card className="mt-3 print:hidden">
      <h2 className="mb-2 text-lg font-medium">Comments</h2>
      {c.comments.length === 0 ? <p className="text-sm text-taupe">No comments yet.</p> : <ul className="mb-3 grid gap-2">{c.comments.map((m, i) => <li key={i} className="rounded-xl bg-surface p-3 text-sm"><b className="font-medium">{m.byName}</b> <span className="text-taupe">{m.fromClient ? "client" : "Webbora"} · {when(m.at)}</span><p className="mt-1 whitespace-pre-wrap">{m.text}</p></li>)}</ul>}
      {can.comment && (
        <form className="grid gap-3" onSubmit={send}>
          <Field label={can.editParty ? "Question or correction" : "Reply"}><textarea className={inputCls} rows={2} required minLength={2} maxLength={600} value={text} onChange={(e) => setText(e.target.value)} /></Field>
          {can.editParty && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={fix} onChange={(e) => setFix(e.target.checked)} /> Correct my details on the contract</label>}
          {fix && <div className="grid gap-3 sm:grid-cols-2"><Field label="Name on the contract"><input className={inputCls} required value={name} onChange={(e) => setName(e.target.value)} /></Field><Field label="Address"><input className={inputCls} value={address} onChange={(e) => setAddress(e.target.value)} /></Field></div>}
          <div><Btn type="submit" disabled={busy}>{busy ? "Sending…" : "Send comment"}</Btn></div>
        </form>
      )}
    </Card>
  );
}

function Supersede({ c, run }: { c: C; run: (reason: string) => Promise<unknown> }) {
  const [open, setOpen] = useState(false), [reason, setReason] = useState("");
  if (!open) return <div className="mt-3 print:hidden"><Btn tone="light" onClick={() => setOpen(true)}>Mark as replaced</Btn></div>;
  return (
    <Card className="mt-3 print:hidden">
      <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); void run(reason).then(() => setOpen(false)); }}>
        <Field label="Why is this contract being replaced?" hint={`${c.title} stays on record and readable. The client is told.`}><input className={inputCls} required minLength={3} value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
        <div className="flex gap-2"><Btn type="submit">Mark as replaced</Btn><Btn tone="light" type="button" onClick={() => setOpen(false)}>Cancel</Btn></div>
      </form>
    </Card>
  );
}


/** A read-only link anyone can open without signing in. It cannot sign, comment or change anything. */
function SharePanel({ id, title, share, setErr, onDone }: { id: string; title: string; share: { expiresAt: string; views: number } | null; setErr: (s: string) => void; onDone: () => void }) {
  const [days, setDays] = useState("14"), [url, setUrl] = useState(""), [copied, setCopied] = useState(false), [busy, setBusy] = useState(false);
  const run = async (fn: () => Promise<void>) => { setErr(""); setBusy(true); try { await fn(); onDone(); } catch (e) { setErr(message(e)); } finally { setBusy(false); } };
  const copy = async () => { try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { /* the field is selectable */ } };
  const text = `Hello, here is the contract "${title}" to read: ${url}`;
  return (
    <Card className="mt-3 print:hidden">
      <h2 className="text-lg font-medium">Share a read-only link</h2>
      <p className="mt-1 text-sm text-taupe">Anyone with the link can read this contract without signing in. They cannot sign or change it. Signing still happens inside the dashboard. The link stops working on the date you choose, or when you stop sharing.</p>
      {share && !url && <p className="mt-2 text-sm">A link is active until {niceDate(share.expiresAt.slice(0, 10))} and has been opened {share.views} time{share.views === 1 ? "" : "s"}. For safety it is only shown when created, so make a new one to copy it again.</p>}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <label className="sr-only" htmlFor="share-days">Link lasts</label>
        <Select id="share-days" value={days} onChange={(e) => setDays(e.target.value)} className={`${inputCls} w-auto`}>
          {[["3", "3 days"], ["7", "7 days"], ["14", "14 days"], ["30", "30 days"], ["90", "90 days"]].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </Select>
        <Btn type="button" disabled={busy} onClick={() => run(async () => { const r = await shareContractLink({ data: { id, days: Number(days) } }); setUrl(`${window.location.origin}${r.path}`); })}>{share ? "Make a new link" : "Create link"}</Btn>
        {share && <Btn type="button" tone="light" disabled={busy} onClick={() => run(async () => { await revokeContractShare({ data: { id } }); setUrl(""); })}>Stop sharing</Btn>}
      </div>
      {url && (
        <div className="mt-3 space-y-2">
          <input readOnly aria-label="Read-only contract link" className={inputCls} value={url} onFocus={(e) => e.currentTarget.select()} />
          <div className="flex flex-wrap gap-2"><Btn type="button" tone="light" onClick={copy}>{copied ? "Copied" : "Copy link"}</Btn><a className="inline-flex min-h-11 items-center rounded-full bg-paper px-4 text-sm text-ink ring-1 ring-ink/10" target="_blank" rel="noopener noreferrer" href={`https://wa.me/?text=${encodeURIComponent(text)}`}>Send on WhatsApp</a></div>
        </div>
      )}
    </Card>
  );
}
