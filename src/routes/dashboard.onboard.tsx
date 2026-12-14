import { Link, createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { assignableMembers } from "@/dashboard/api/clients.functions";
import { onboardClient } from "@/dashboard/api/onboard.functions";
import { buildTemplate } from "@/dashboard/lib/contracts";
import { formatKes, parseKes } from "@/dashboard/lib/money";
import { PACKAGES, PACKAGE_KEYS, type PackageKey } from "@/lib/pricing";
import { Select } from "@/dashboard/components/overlay";
import { Btn, Card, Chip, Field, Notice, PageTitle, inputCls, message, useReauth } from "@/dashboard/components/ui";

export const Route = createFileRoute("/dashboard/onboard")({
  staticData: { sitemap: false },
  loader: async () => (await assignableMembers()).members,
  component: Onboard,
});

type Person = { name: string; role: string; email: string; phone: string; morePhones: string; moreEmails: string; login: boolean; loginRole: "client_owner" | "client_billing" | "client_viewer" };
const blankPerson = (): Person => ({ name: "", role: "", email: "", phone: "", morePhones: "", moreEmails: "", login: false, loginRole: "client_viewer" });
const list = (t: string) => t.split(/[\n,;]+/).map((x) => x.trim()).filter(Boolean);
const PHASES = ["Phase 1: UI design and mockups", "Phase 2: Build", "Phase 3: Testing and fixes", "Phase 4: Launch and handover"];
const iso = (d: Date) => d.toISOString().slice(0, 10);

function Section({ n, title, hint, children }: { n: number; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <Card>
      <h2 className="flex items-center gap-3 text-lg font-bold"><span className="grid size-7 place-items-center rounded-full bg-ink text-sm text-cream" aria-hidden>{n}</span>{title}</h2>
      {hint && <p className="mb-4 mt-1 text-sm text-taupe">{hint}</p>}
      <div className={hint ? "" : "mt-4"}>{children}</div>
    </Card>
  );
}

function Onboard() {
  const people = Route.useLoaderData(), me = Route.useRouteContext().me!, run = useReauth();
  const can = { project: me.caps.includes("sites.edit"), contract: me.caps.includes("contracts.edit"), logins: me.caps.includes("team.manage") };
  const [c, setC] = useState({ name: "", kind: "company" as "company" | "individual", status: "lead" as "lead" | "active", email: "", phone: "", address: "", website: "", regNo: "", kraPin: "", industry: "" });
  const [persons, setPersons] = useState<Person[]>([blankPerson()]);
  const [proj, setProj] = useState({ on: true, name: "", summary: "", startsOn: "", dueOn: "" });
  const [note, setNote] = useState("");
  const [con, setCon] = useState({ on: true, pkg: "custom" as PackageKey, total: "", dates: ["", "", "", ""], scope: buildTemplate("custom").scope.join("\n"), scopeEdited: false });
  const [team, setTeam] = useState<string[]>([]), [board, setBoard] = useState(false), [shareNote, setShareNote] = useState("");
  const [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const [done, setDone] = useState<Awaited<ReturnType<typeof onboardClient>> | null>(null);

  const setP = (i: number, p: Partial<Person>) => setPersons(persons.map((x, j) => (j === i ? { ...x, ...p } : x)));
  const cents = parseKes(con.total);
  const spread = () => {
    if (!proj.startsOn || !proj.dueOn) { setErr("Set the project start and due dates first."); return; }
    const a = new Date(`${proj.startsOn}T00:00:00Z`).getTime(), b = new Date(`${proj.dueOn}T00:00:00Z`).getTime();
    if (b <= a) { setErr("The due date must be after the start date."); return; }
    setErr(""); setCon({ ...con, dates: [0.4, 0.7, 0.9, 1].map((f) => iso(new Date(a + (b - a) * f))) });
  };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr("");
    const real = persons.filter((p) => p.name.trim());
    if (con.on && can.contract && cents === null) { setErr("Type the agreed price in KES, for example 250,000."); return; }
    const logins = real.flatMap((p, i) => (p.login && p.email.trim() ? [{ contactIndex: i, role: p.loginRole, email: p.email.trim() }] : []));
    if (real.some((p) => p.login && !p.email.trim())) { setErr("A person who gets a sign-in needs an email address."); return; }
    setBusy(true);
    try {
      const r = await run(() => onboardClient({ data: {
        client: c, assignedTo: team,
        contacts: real.map((p) => ({ name: p.name, role: p.role, email: p.email, phone: p.phone, morePhones: list(p.morePhones), moreEmails: list(p.moreEmails) })),
        project: proj.on && proj.name.trim() ? { name: proj.name, summary: proj.summary, startsOn: proj.startsOn, dueOn: proj.dueOn } : null,
        meetingNote: note,
        contract: con.on && can.contract && cents !== null ? { package: con.pkg, total: cents, dueDates: con.dates, scope: con.scope.split("\n").map((x) => x.trim()).filter(Boolean) } : null,
        logins, share: team.length || board ? { memberIds: team, toBoard: board, note: shareNote } : null,
      } }));
      setDone(r);
    } catch (x) { setErr(message(x)); } finally { setBusy(false); }
  };

  if (done) {
    return (
      <>
        <PageTitle title="Onboarding complete" />
        <Card className="space-y-4">
          <p className="text-sm"><b>{c.name}</b> is set up. Here is what was created:</p>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            <li>Client and {persons.filter((p) => p.name.trim()).length} contact(s)</li>
            {done.contractId && <li>A draft contract for {formatKes(cents ?? 0)}, not yet sent</li>}
            {done.shared > 0 && <li>Shared with {done.shared} team member(s)</li>}
            {done.skipped.length > 0 && <li>Skipped: {done.skipped.join("; ")}</li>}
          </ul>
          {done.logins.length > 0 && (
            <div className="space-y-2">
              <Notice tone="good">Give each person their temporary password yourself, for example on WhatsApp. It is shown only now, and they must change it at first sign-in.</Notice>
              <ul className="divide-y divide-ink/5 rounded-2xl bg-surface px-4 text-sm">
                {done.logins.map((l) => <li key={l.email} className="py-3"><b>{l.name}</b> <span className="text-taupe">({l.email})</span><br />Temporary password: <b className="select-all font-mono">{l.tempPassword}</b></li>)}
              </ul>
              <p className="text-sm text-taupe">They sign in at <b>/dashboard/login</b> on this site.</p>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <Link to="/dashboard/clients/$id" params={{ id: done.clientId }} className="inline-flex h-11 items-center rounded-xl bg-ink px-5 text-sm font-bold text-cream">Open the client</Link>
            {done.contractId && <Link to="/dashboard/contracts/$id" params={{ id: done.contractId }} className="inline-flex h-11 items-center rounded-xl bg-paper px-5 text-sm font-bold ring-1 ring-ink/10">Review the contract</Link>}
          </div>
        </Card>
      </>
    );
  }

  return (
    <>
      <PageTitle title="Onboard a client"><Link to="/dashboard/clients" className="text-sm text-taupe underline">Back to clients</Link></PageTitle>
      <p className="mb-4 max-w-2xl text-sm text-taupe">Fill this in once after the first meeting. It creates the client, their people, the project, a draft contract, their sign-ins and tells your team, so nothing is forgotten. Everything can be changed later.</p>
      <form className="grid gap-4" onSubmit={submit}>
        <Section n={1} title="The client">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name"><input className={inputCls} required value={c.name} onChange={(e) => setC({ ...c, name: e.target.value })} placeholder="Paysasa" /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Type"><Select className={inputCls} value={c.kind} onChange={(e) => setC({ ...c, kind: e.target.value as typeof c.kind })}><option value="company">Company</option><option value="individual">Individual</option></Select></Field>
              <Field label="Status"><Select className={inputCls} value={c.status} onChange={(e) => setC({ ...c, status: e.target.value as typeof c.status })}><option value="lead">Lead (still talking)</option><option value="active">Active (agreed)</option></Select></Field>
            </div>
            <Field label="Company email"><input className={inputCls} type="email" value={c.email} onChange={(e) => setC({ ...c, email: e.target.value })} /></Field>
            <Field label="Company phone"><input className={inputCls} value={c.phone} onChange={(e) => setC({ ...c, phone: e.target.value })} /></Field>
            <Field label="Website"><input className={inputCls} value={c.website} onChange={(e) => setC({ ...c, website: e.target.value })} /></Field>
            <Field label="Address"><input className={inputCls} value={c.address} onChange={(e) => setC({ ...c, address: e.target.value })} /></Field>
            {c.kind === "company" && (<>
              <Field label="Registration number"><input className={inputCls} value={c.regNo} onChange={(e) => setC({ ...c, regNo: e.target.value })} /></Field>
              <Field label="KRA PIN"><input className={inputCls} maxLength={20} value={c.kraPin} onChange={(e) => setC({ ...c, kraPin: e.target.value.toUpperCase() })} /></Field>
              <Field label="Industry"><input className={inputCls} value={c.industry} onChange={(e) => setC({ ...c, industry: e.target.value })} placeholder="Fintech" /></Field>
            </>)}
          </div>
        </Section>

        <Section n={2} title="The people" hint="The first person is the main contact. Add as many phone numbers and emails as they gave you.">
          <div className="grid gap-3">
            {persons.map((p, i) => (
              <fieldset key={i} className="grid gap-3 rounded-2xl bg-surface p-4 sm:grid-cols-2">
                <legend className="px-1 text-sm font-bold">{i === 0 ? "Main contact" : `Person ${i + 1}`}</legend>
                <Field label="Name"><input className={inputCls} value={p.name} onChange={(e) => setP(i, { name: e.target.value })} placeholder="Kamau Njoroge" /></Field>
                <Field label="Role"><input className={inputCls} value={p.role} onChange={(e) => setP(i, { role: e.target.value })} placeholder="CEO" /></Field>
                <Field label="Email"><input className={inputCls} type="email" value={p.email} onChange={(e) => setP(i, { email: e.target.value })} /></Field>
                <Field label="Phone"><input className={inputCls} value={p.phone} onChange={(e) => setP(i, { phone: e.target.value })} /></Field>
                <Field label="Other emails" hint="One per line or separated by commas."><textarea rows={2} className={inputCls} value={p.moreEmails} onChange={(e) => setP(i, { moreEmails: e.target.value })} /></Field>
                <Field label="Other phone numbers" hint="One per line or separated by commas."><textarea rows={2} className={inputCls} value={p.morePhones} onChange={(e) => setP(i, { morePhones: e.target.value })} /></Field>
                {i > 0 && <div className="sm:col-span-2"><Btn tone="light" onClick={() => setPersons(persons.filter((_, j) => j !== i))}>Remove this person</Btn></div>}
              </fieldset>
            ))}
          </div>
          <div className="mt-3"><Btn tone="light" onClick={() => setPersons([...persons, blankPerson()])}>Add another person</Btn></div>
        </Section>

        {can.project && (
          <Section n={3} title="The project and timeline" hint="What they asked us to build and when they want it.">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Project name"><input className={inputCls} value={proj.name} onChange={(e) => setProj({ ...proj, name: e.target.value })} placeholder="Client management application" /></Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Start date"><input type="date" className={inputCls} value={proj.startsOn} onChange={(e) => setProj({ ...proj, startsOn: e.target.value })} /></Field>
                <Field label="Due date"><input type="date" className={inputCls} value={proj.dueOn} onChange={(e) => setProj({ ...proj, dueOn: e.target.value })} /></Field>
              </div>
              <div className="sm:col-span-2"><Field label="What they want" hint="The description they gave you. Up to 1,000 characters."><textarea rows={4} maxLength={1000} className={inputCls} value={proj.summary} onChange={(e) => setProj({ ...proj, summary: e.target.value })} /></Field></div>
              <div className="sm:col-span-2"><Field label="Notes from the meeting" hint="Saved as a note on the client."><textarea rows={3} maxLength={4000} className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} /></Field></div>
            </div>
          </Section>
        )}

        {can.contract && (
          <Section n={4} title="Price and contract" hint="Creates a draft contract split into four phases (40, 30, 20 and 10 percent). It is not sent until you send it.">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Package"><Select className={inputCls} value={con.pkg} onChange={(e) => { const k = e.target.value as PackageKey; setCon({ ...con, pkg: k, ...(con.scopeEdited ? {} : { scope: buildTemplate(k).scope.join("\n") }) }); }}>{PACKAGE_KEYS.map((k) => <option key={k} value={k}>{PACKAGES[k].name}</option>)}</Select></Field>
              <Field label="Agreed total price (KES)" hint={cents !== null ? `Phases: ${[40, 30, 20, 10].map((p) => formatKes(Math.floor((cents * p) / 100))).join(", ")} (last takes any rounding)` : "For example 250,000"}><input className={inputCls} inputMode="decimal" value={con.total} onChange={(e) => setCon({ ...con, total: e.target.value })} placeholder="250,000" /></Field>
              <div className="sm:col-span-2">
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2"><span className="text-sm font-semibold">When each phase is due</span><Btn tone="light" onClick={spread}>Spread evenly across the project dates</Btn></div>
                <div className="grid gap-2 sm:grid-cols-2">{PHASES.map((n, i) => <Field key={n} label={n}><input type="date" className={inputCls} value={con.dates[i]} onChange={(e) => setCon({ ...con, dates: con.dates.map((d, j) => (j === i ? e.target.value : d)) })} /></Field>)}</div>
              </div>
              <div className="sm:col-span-2"><Field label="What is included" hint="One item per line. Change it to match what you agreed."><textarea rows={6} className={inputCls} value={con.scope} onChange={(e) => setCon({ ...con, scope: e.target.value, scopeEdited: true })} /></Field></div>
              <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={con.on} onChange={(e) => setCon({ ...con, on: e.target.checked })} /> Create the draft contract</label>
            </div>
          </Section>
        )}

        {can.logins && (
          <Section n={5} title="Their sign-in" hint="Choose who from the client gets a login. You will be shown each temporary password once, to pass on yourself.">
            <ul className="grid gap-3">
              {persons.filter((p) => p.name.trim()).length === 0 && <li className="text-sm text-taupe">Add people above first.</li>}
              {persons.map((p, i) => p.name.trim() && (
                <li key={i} className="grid gap-3 rounded-2xl bg-surface p-4 sm:grid-cols-[1fr_14rem] sm:items-end">
                  <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={p.login} onChange={(e) => setP(i, { login: e.target.checked })} /> {p.name} {p.role && <Chip>{p.role}</Chip>} <span className="font-normal text-taupe">{p.email || "needs an email"}</span></label>
                  {p.login && <Field label="Access level"><Select className={inputCls} value={p.loginRole} onChange={(e) => setP(i, { loginRole: e.target.value as Person["loginRole"] })}><option value="client_owner">Owner: contracts, invoices, support</option><option value="client_billing">Billing: invoices and finance support</option><option value="client_viewer">Viewer: read only</option></Select></Field>}
                </li>
              ))}
            </ul>
          </Section>
        )}

        <Section n={can.logins ? 6 : 5} title="Your team" hint="Choose who looks after this client. They are given access and sent a message with a link, and you can also post it on the notice board.">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Team members">
            {people.map((p) => { const on = team.includes(p.id); return <button type="button" key={p.id} aria-pressed={on} onClick={() => setTeam(on ? team.filter((x) => x !== p.id) : [...team, p.id])} className={`min-h-10 rounded-full px-4 text-sm font-semibold ${on ? "bg-ink text-cream" : "bg-surface ring-1 ring-ink/10"}`}>{p.name}</button>; })}
          </div>
          <div className="mt-4 grid gap-3">
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={board} onChange={(e) => setBoard(e.target.checked)} /> Also post it on the notice board</label>
            <Field label="A note for them (optional)"><textarea rows={2} maxLength={600} className={inputCls} value={shareNote} onChange={(e) => setShareNote(e.target.value)} placeholder="For example: kickoff Monday, start with the client list." /></Field>
          </div>
        </Section>

        {err && <Notice>{err}</Notice>}
        <div><Btn type="submit" disabled={busy || !c.name.trim()}>{busy ? "Creating…" : "Create everything"}</Btn></div>
      </form>
    </>
  );
}
