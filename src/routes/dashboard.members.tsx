import { createFileRoute, redirect, useRouter } from "@tanstack/react-router";
import { Select } from "@/dashboard/components/overlay";
import { useState } from "react";
import { createMember, listMembers, resetMember, updateMember } from "@/dashboard/api/admin.functions";
import { CHANNELS, CHANNEL_KEYS, channelsOf, type Channel } from "@/dashboard/lib/messages";
import { setRouting } from "@/dashboard/api/messages.functions";
import { CAPABILITIES, type Capability } from "@/dashboard/lib/capabilities";
import { Btn, Card, Chip, Field, Notice, PageTitle, inputCls, message, useReauth, when } from "@/dashboard/components/ui";

export const Route = createFileRoute("/dashboard/members")({
  staticData: { sitemap: false },
  beforeLoad: ({ context }) => { if (!context.me?.caps.includes("team.view")) throw redirect({ to: "/dashboard" }); }, loader: () => listMembers(), component: Members });

function Members() {
  const { members, roles, clients } = Route.useLoaderData();
  const { me } = Route.useRouteContext();
  const router = useRouter(), run = useReauth();
  const canManage = me!.caps.includes("team.manage");
  const canRoute = me!.caps.includes("messages.route");
  const [adding, setAdding] = useState(false), [f, setF] = useState({ name: "", email: "", role: "support_agent", clientId: "" });
  const [rt, setRt] = useState<RouteVal>({ channels: null, clients: null });
  const [err, setErr] = useState(""), [secret, setSecret] = useState<{ who: string; pw: string } | null>(null), [open, setOpen] = useState<string | null>(null);
  const act = async (fn: () => Promise<unknown>) => { setErr(""); try { await run(fn); await router.invalidate(); } catch (e) { setErr(message(e)); } };
  return (
    <>
      <PageTitle title="Members">{canManage && <Btn onClick={() => setAdding(!adding)}>{adding ? "Close" : "Add member"}</Btn>}</PageTitle>
      {err && <div className="mb-3"><Notice>{err}</Notice></div>}
      {secret && (
        <div className="mb-3"><Notice tone="good">Temporary password for {secret.who}: <b className="select-all font-mono">{secret.pw}</b>. It is shown once. They must change it at first sign-in. <button type="button" className="ml-2 underline" onClick={() => setSecret(null)}>Hide</button></Notice></div>
      )}
      {adding && (
        <Card className="mb-3">
          <form className="grid gap-4 sm:grid-cols-3" onSubmit={(e) => { e.preventDefault(); void act(async () => { const r = await createMember({ data: { name: f.name, email: f.email, role: f.role, ...(f.role.startsWith("client_") ? { clientId: f.clientId } : {}), ...(canRoute && !f.role.startsWith("client_") ? { channels: rt.channels, onlyClients: rt.clients } : {}) } }); setRt({ channels: null, clients: null }); setSecret({ who: f.email, pw: r.tempPassword }); setAdding(false); setF({ name: "", email: "", role: "support_agent", clientId: "" }); }); }}>
            <Field label="Name"><input className={inputCls} required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
            <Field label="Email"><input className={inputCls} type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
            <Field label="Role"><Select className={inputCls} value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}>{roles.map((r) => <option key={r.key} value={r.key}>{r.name}</option>)}</Select></Field>
            {f.role.startsWith("client_") && <Field label="Client" hint="Client sign-ins see only this client's own records."><Select className={inputCls} required value={f.clientId} onChange={(e) => setF({ ...f, clientId: e.target.value })}><option value="">Choose a client</option>{clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></Field>}
            {canRoute && !f.role.startsWith("client_") && <div className="sm:col-span-3"><RoutingPicker role={f.role} value={rt} onChange={setRt} clients={clients} /></div>}
            <div className="sm:col-span-3"><Btn type="submit">Create member</Btn></div>
          </form>
        </Card>
      )}
      <div className="grid gap-3 md:grid-cols-2">
        {members.map((m) => {
          const self = m.id === me!.id;
          return (
            <Card key={m.id}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0"><p className="truncate text-base font-medium">{m.name}{self && <span className="text-taupe"> (you)</span>}</p><p className="truncate text-sm text-taupe">{m.email}</p></div>
                <div className="flex shrink-0 flex-wrap justify-end gap-1.5"><Chip>{m.roleName}</Chip>{m.clientName && <Chip>{m.clientName}</Chip>}{m.status === "suspended" && <Chip tone="bad">Suspended</Chip>}<Chip tone={m.twoFactor ? "good" : "warn"}>{m.twoFactor ? "2FA on" : "No 2FA"}</Chip></div>
              </div>
              <p className="mt-2 text-xs text-taupe">Last sign-in {when(m.lastSignInAt)}</p>
              {canManage && !self && (
                <>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Select aria-label={`Role for ${m.name}`} className="rounded-full bg-surface px-3 py-2 text-sm ring-1 ring-ink/10" value={m.role} onChange={(e) => void act(() => updateMember({ data: { id: m.id, role: e.target.value } }))}>{roles.map((r) => <option key={r.key} value={r.key}>{r.name}</option>)}</Select>
                    <Btn tone="light" onClick={() => setOpen(open === m.id ? null : m.id)}>Extra access</Btn>
                    {canRoute && !m.role.startsWith("client_") && <Btn tone="light" onClick={() => setOpen(open === `r${m.id}` ? null : `r${m.id}`)}>Client messages</Btn>}
                    <Btn tone="light" onClick={() => void act(async () => { const r = await resetMember({ data: { id: m.id, resetTwoFactor: false } }); setSecret({ who: m.email, pw: r.tempPassword }); })}>Reset password</Btn>
                    <Btn tone={m.status === "active" ? "danger" : "dark"} onClick={() => void act(() => updateMember({ data: { id: m.id, status: m.status === "active" ? "suspended" : "active" } }))}>{m.status === "active" ? "Suspend" : "Reactivate"}</Btn>
                  </div>
                  {open === `r${m.id}` && <RoutingEditor id={m.id} role={m.role} current={m.routing} clients={clients} act={act} />}
                  {open === m.id && <Extra id={m.id} current={m.extraCaps} mine={me!.caps} act={act} />}
                </>
              )}
            </Card>
          );
        })}
      </div>
    </>
  );
}

function Extra({ id, current, mine, act }: { id: string; current: string[]; mine: string[]; act: (fn: () => Promise<unknown>) => Promise<void> }) {
  const [sel, setSel] = useState(new Set(current));
  return (
    <div className="mt-4 rounded-2xl bg-surface p-3">
      <p className="mb-2 text-xs text-taupe">Single capabilities on top of the role. You can only grant ones you hold.</p>
      <div className="grid max-h-56 gap-1 overflow-y-auto sm:grid-cols-2">
        {(Object.keys(CAPABILITIES) as Capability[]).map((c) => (
          <label key={c} className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm ${mine.includes(c) ? "" : "opacity-40"}`}>
            <input type="checkbox" disabled={!mine.includes(c)} checked={sel.has(c)} onChange={(e) => { const n = new Set(sel); if (e.target.checked) n.add(c); else n.delete(c); setSel(n); }} />{CAPABILITIES[c]}
          </label>
        ))}
      </div>
      <Btn className="mt-3" onClick={() => void act(() => updateMember({ data: { id, extraCaps: [...sel] } }))}>Save access</Btn>
    </div>
  );
}

type RouteVal = { channels: Channel[] | null; clients: string[] | null };
/** Which desks a person answers and which clients' messages reach them. Left alone, a person covers the desks their role normally does and sees every client. */
function RoutingPicker({ role, value, onChange, clients }: { role: string; value: RouteVal; onChange: (v: RouteVal) => void; clients: { id: string; name: string }[] }) {
  const eff = channelsOf(role, value.channels ? { channels: value.channels } : null);
  const only = value.clients !== null;
  return (
    <fieldset className="space-y-3 rounded-2xl bg-surface p-3">
      <legend className="px-1 text-sm font-semibold">Client messages</legend>
      <p className="text-xs text-taupe">Choose which client desks this person answers. The owner and administrators always see everything.</p>
      <div className="flex flex-wrap gap-3">
        {CHANNEL_KEYS.map((ch) => (
          <label key={ch} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={eff.includes(ch)} onChange={(e) => { const n = new Set<Channel>(eff); if (e.target.checked) n.add(ch); else n.delete(ch); onChange({ ...value, channels: [...n] }); }} />{CHANNELS[ch]} desk</label>
        ))}
      </div>
      <div className="space-y-2">
        <label className="flex items-center gap-2 text-sm"><input type="radio" name={`who-${role}`} checked={!only} onChange={() => onChange({ ...value, clients: null })} />Messages from all clients (shared pool)</label>
        <label className="flex items-center gap-2 text-sm"><input type="radio" name={`who-${role}`} checked={only} onChange={() => onChange({ ...value, clients: [] })} />Only messages from the clients I pick</label>
        {only && (
          <div className="grid max-h-40 gap-1 overflow-y-auto sm:grid-cols-2" role="group" aria-label="Clients">
            {clients.map((c) => (
              <label key={c.id} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={value.clients!.includes(c.id)} onChange={(e) => { const n = new Set(value.clients); if (e.target.checked) n.add(c.id); else n.delete(c.id); onChange({ ...value, clients: [...n] }); }} />{c.name}</label>
            ))}
          </div>
        )}
        {only && <p className="text-xs text-taupe">Picked clients' messages go only to this person (and the owner and administrators), not to the shared pool.</p>}
      </div>
    </fieldset>
  );
}
function RoutingEditor({ id, role, current, clients, act }: { id: string; role: string; current: { channels: string[] | null; clients: string[] | null } | null; clients: { id: string; name: string }[]; act: (fn: () => Promise<unknown>) => Promise<void> }) {
  const [v, setV] = useState<RouteVal>({ channels: (current?.channels as Channel[] | null) ?? null, clients: current?.clients ?? null });
  return (
    <div className="mt-4 space-y-3">
      <RoutingPicker role={role} value={v} onChange={setV} clients={clients} />
      <div className="flex flex-wrap gap-2">
        <Btn onClick={() => void act(() => setRouting({ data: { memberId: id, channels: v.channels, clients: v.clients && v.clients.length ? v.clients : null } }))}>Save client messages</Btn>
        <Btn tone="light" onClick={() => { setV({ channels: null, clients: null }); void act(() => setRouting({ data: { memberId: id, channels: null, clients: null } })); }}>Back to role default</Btn>
      </div>
    </div>
  );
}
