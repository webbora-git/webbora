import { createFileRoute, redirect, useRouter } from "@tanstack/react-router";
import { Select } from "@/dashboard/components/overlay";
import { useState } from "react";
import { deleteRole, listRoles, saveRole } from "@/dashboard/api/admin.functions";
import { CAPABILITIES, type Capability, type Scope } from "@/dashboard/lib/capabilities";
import { Btn, Card, Chip, Field, Notice, PageTitle, inputCls, message, useReauth } from "@/dashboard/components/ui";

export const Route = createFileRoute("/dashboard/roles")({
  staticData: { sitemap: false },
  beforeLoad: ({ context }) => { if (!context.me?.caps.includes("team.view") && !context.me?.caps.includes("roles.manage")) throw redirect({ to: "/dashboard" }); }, loader: () => listRoles(), component: Roles });
const SCOPE: Record<Scope, string> = { everything: "All clients", assigned: "Assigned clients", own: "Own records" };
type Draft = { key?: string; name: string; summary: string; scope: Scope; require2fa: boolean; capabilities: string[] };
const blank: Draft = { name: "", summary: "", scope: "assigned", require2fa: false, capabilities: [] };

function Roles() {
  const roles = Route.useLoaderData();
  const { me } = Route.useRouteContext();
  const router = useRouter(), run = useReauth();
  const canManage = me!.caps.includes("roles.manage");
  const [draft, setDraft] = useState<Draft | null>(null), [err, setErr] = useState(""), [openKey, setOpenKey] = useState<string | null>(null);
  const act = async (fn: () => Promise<unknown>) => { setErr(""); try { await run(fn); await router.invalidate(); return true; } catch (e) { setErr(message(e)); return false; } };
  return (
    <>
      <PageTitle title="Roles">{canManage && <Btn onClick={() => setDraft(draft ? null : blank)}>{draft && !draft.key ? "Close" : "New role"}</Btn>}</PageTitle>
      <p className="mb-4 max-w-2xl text-sm text-taupe">A role is a saved bundle of capabilities. Built-in roles are fixed; create your own for anything else. Members can also get single extra capabilities.</p>
      {err && <div className="mb-3"><Notice>{err}</Notice></div>}
      {draft && (
        <Card className="mb-3">
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void act(() => saveRole({ data: draft })).then((ok) => ok && setDraft(null)); }}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Role name"><input className={inputCls} required value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></Field>
              <Field label="Reaches"><Select className={inputCls} value={draft.scope} onChange={(e) => setDraft({ ...draft, scope: e.target.value as Scope })}>{(Object.keys(SCOPE) as Scope[]).map((s) => <option key={s} value={s}>{SCOPE[s]}</option>)}</Select></Field>
              <div className="sm:col-span-2"><Field label="What this role is for"><input className={inputCls} value={draft.summary} onChange={(e) => setDraft({ ...draft, summary: e.target.value })} /></Field></div>
            </div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={draft.require2fa} onChange={(e) => setDraft({ ...draft, require2fa: e.target.checked })} />Require two-factor sign-in</label>
            <div className="grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
              {(Object.keys(CAPABILITIES) as Capability[]).map((c) => (
                <label key={c} className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm ${me!.caps.includes(c) ? "" : "opacity-40"}`}>
                  <input type="checkbox" disabled={!me!.caps.includes(c)} checked={draft.capabilities.includes(c)} onChange={(e) => setDraft({ ...draft, capabilities: e.target.checked ? [...draft.capabilities, c] : draft.capabilities.filter((x) => x !== c) })} />{CAPABILITIES[c]}
                </label>
              ))}
            </div>
            <div className="flex gap-2"><Btn type="submit">{draft.key ? "Save role" : "Create role"}</Btn><Btn tone="light" onClick={() => setDraft(null)}>Cancel</Btn></div>
          </form>
        </Card>
      )}
      <div className="grid gap-3 md:grid-cols-2">
        {roles.map((r) => (
          <Card key={r.key}>
            <div className="flex items-start justify-between gap-3"><div><p className="text-base font-medium">{r.name}</p><p className="mt-1 text-sm text-taupe">{r.summary || "No description."}</p></div><div className="flex flex-wrap justify-end gap-1.5"><Chip>{SCOPE[r.scope]}</Chip>{r.require2fa && <Chip tone="good">2FA required</Chip>}</div></div>
            <p className="mt-3 text-xs text-taupe">{r.members} {r.members === 1 ? "member" : "members"} · {r.capabilities.length} capabilities {!r.builtin && "· custom"}</p>
            <div className="mt-3 flex flex-wrap gap-2"><Btn tone="light" onClick={() => setOpenKey(openKey === r.key ? null : r.key)}>{openKey === r.key ? "Hide" : "See capabilities"}</Btn>
              {canManage && !r.builtin && <><Btn tone="light" onClick={() => setDraft({ key: r.key, name: r.name, summary: r.summary, scope: r.scope, require2fa: r.require2fa, capabilities: r.capabilities })}>Edit</Btn><Btn tone="danger" onClick={() => void act(() => deleteRole({ data: { key: r.key } }))}>Delete</Btn></>}</div>
            {openKey === r.key && <ul className="mt-3 grid gap-1 rounded-2xl bg-surface p-3 text-sm sm:grid-cols-2">{r.capabilities.length ? r.capabilities.map((c) => <li key={c}>{CAPABILITIES[c]}</li>) : <li className="text-taupe">Nothing yet.</li>}</ul>}
          </Card>
        ))}
      </div>
    </>
  );
}
