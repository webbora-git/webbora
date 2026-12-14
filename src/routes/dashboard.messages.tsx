import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { BRAND } from "@/lib/brand";
import { useCallback, useEffect, useRef, useState } from "react";
import { chatMessages, chatOverview, listEnquiries, sendMessage, setEnquiryStatus } from "@/dashboard/api/messages.functions";
import { splitLinks } from "@/dashboard/lib/messages";
import { Btn, Card, Notice, PageTitle, inputCls, message, when } from "@/dashboard/components/ui";

export const Route = createFileRoute("/dashboard/messages")({
  staticData: { sitemap: false },
  validateSearch: (s: Record<string, unknown>) => ({ c: typeof s["c"] === "string" ? (s["c"] as string) : undefined }),
  loader: () => chatOverview(),
  component: Messages,
});

type Overview = Awaited<ReturnType<typeof chatOverview>>;
type Conv = Awaited<ReturnType<typeof chatMessages>>;
type Row = { key: string; title: string; sub: string; lastText: string; unread: boolean };

const Dot = () => <span aria-label="Unread" className="mt-1.5 inline-block size-2 shrink-0 rounded-full bg-violet" />;

function Body({ text }: { text: string }) {
  return <p className="whitespace-pre-wrap break-words">{splitLinks(text).map((p, i) => p.link ? <a key={i} href={p.t} target="_blank" rel="noopener noreferrer nofollow" className="underline">{p.t}</a> : <span key={i}>{p.t}</span>)}</p>;
}

function Messages() {
  const first = Route.useLoaderData();
  const { c } = Route.useSearch();
  const nav = useNavigate();
  const [ov, setOv] = useState<Overview>(first);
  const isClient = ov.mode === "client";
  const [enq, setEnq] = useState<Awaited<ReturnType<typeof listEnquiries>> | null>(null);
  const loadEnq = useCallback(() => { listEnquiries().then(setEnq).catch(() => setEnq(null)); }, []);
  const [tab, setTab] = useState<"board" | "team" | "clients" | "web">(c === "enquiries" ? "web" : c?.startsWith("client:") ? "clients" : c?.startsWith("dm:") ? "team" : "board");
  const [key, setKey] = useState<string | null>(c === "enquiries" ? null : c ?? (isClient ? null : "board"));
  const [conv, setConv] = useState<Conv | null>(null);
  const [text, setText] = useState(""), [err, setErr] = useState(""), [busy, setBusy] = useState(false), [filter, setFilter] = useState("");
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => { if (first.mode === "company") { loadEnq(); const t = setInterval(loadEnq, 30_000); return () => clearInterval(t); } return undefined; }, [first.mode, loadEnq]);
  const refreshOv = useCallback(() => { chatOverview().then(setOv).catch(() => undefined); window.dispatchEvent(new Event("studio-chat")); }, []);
  const load = useCallback((k: string) => { chatMessages({ data: { key: k } }).then((r) => { setConv(r); setErr(""); }).catch((e) => { setErr(message(e)); setConv(null); }); }, []);
  useEffect(() => { if (!key) { setConv(null); return; } load(key); const t = setInterval(() => { load(key); refreshOv(); }, 20_000); return () => clearInterval(t); }, [key, load, refreshOv]);
  useEffect(() => { if (conv) end.current?.scrollIntoView({ block: "nearest" }); }, [conv?.messages.length]);
  useEffect(() => { if (conv) window.dispatchEvent(new Event("studio-chat")); }, [conv?.title]);
  useEffect(() => { if (c === "enquiries") { setTab("web"); setKey(null); } else if (c && c !== key) { setKey(c); setTab(c.startsWith("client:") ? "clients" : c.startsWith("dm:") ? "team" : "board"); } }, [c]); // eslint-disable-line react-hooks/exhaustive-deps

  const open = (k: string) => { setKey(k); setConv(null); setErr(""); void nav({ to: "/dashboard/messages", search: { c: k }, replace: true }); };
  const send = async () => {
    if (!key || !text.trim()) return;
    setBusy(true); setErr("");
    try { await sendMessage({ data: { key, text } }); setText(""); load(key); refreshOv(); } catch (e) { setErr(message(e)); } finally { setBusy(false); }
  };

  const rows: Row[] = isClient
    ? ov.desks.map((d) => ({ key: d.key, title: d.label, sub: d.hint, lastText: d.lastText, unread: d.unread }))
    : tab === "board" ? (ov.board ? [{ key: "board", title: "Notice board", sub: "Everyone on the team", lastText: ov.board.lastText, unread: ov.board.unread }] : [])
    : tab === "team" ? ov.people.filter((p) => p.name.toLowerCase().includes(filter.toLowerCase())).map((p) => ({ key: p.key, title: p.name, sub: p.roleName, lastText: p.lastText, unread: p.unread }))
    : ov.clients.filter((p) => p.clientName.toLowerCase().includes(filter.toLowerCase())).map((p) => ({ key: p.key, title: p.clientName, sub: `${p.channel} desk`, lastText: p.lastText, unread: p.unread }));
  const unreadIn = (t: "board" | "team" | "clients" | "web") => (t === "web" ? !!enq?.some((e) => e.status === "new") : t === "board" ? !!ov.board?.unread : t === "team" ? ov.people.some((p) => p.unread) : ov.clients.some((p) => p.unread));

  return (
    <>
      <PageTitle title={isClient ? "Support" : "Messages"} />
      {!isClient && (
        <div role="tablist" aria-label="Message lists" className="mb-3 flex flex-wrap gap-2">
          {(([["board", "Notice board"], ["team", "Team"], ["clients", "Client desks"], ...(enq ? [["web", "Website enquiries"]] : [])]) as ["board" | "team" | "clients" | "web", string][]).map(([t, l]) => (
            <button key={t} role="tab" aria-selected={tab === t} type="button" onClick={() => { setTab(t); setFilter(""); if (t === "board") open("board"); if (t === "web") { setKey(null); loadEnq(); } }} className={`inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold ${tab === t ? "bg-ink text-cream" : "bg-surface ring-1 ring-ink/10"}`}>{l}{unreadIn(t) && <span className="size-2 rounded-full bg-alert" aria-label="New messages" />}</button>
          ))}
        </div>
      )}
      {!isClient && tab === "web" ? (
        <Card>
          <p className="mb-3 text-sm text-taupe">Messages sent from the chat on the company site. Visitors have no sign-in, so reply on the phone number or email they left, then mark it done.</p>
          {!enq || enq.length === 0 ? <p className="text-sm text-taupe">No enquiries yet.</p> : (
            <ul className="divide-y divide-ink/5">
              {enq.map((e) => (
                <li key={e.id} className="space-y-1 py-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2"><p className="font-semibold">{e.name || "Visitor"} <span className="font-normal text-taupe">· {e.desk} · {when(e.at)}</span></p><span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${e.status === "new" ? "bg-warn-bg text-warn-ink" : "bg-ink/[0.06] text-taupe"}`}>{e.status === "new" ? "New" : `Done${e.doneBy ? ` by ${e.doneBy}` : ""}`}</span></div>
                  <p className="whitespace-pre-wrap break-words">{e.message}</p>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <span className="select-all rounded-lg bg-surface px-2.5 py-1 font-mono text-xs">{e.contact}</span>
                    {/^[+\d]/.test(e.contact) && <a className="rounded-full bg-surface px-3 py-1 text-xs font-semibold ring-1 ring-ink/10" target="_blank" rel="noopener noreferrer" href={`https://wa.me/${e.contact.replace(/\D/g, "").replace(/^0/, "254")}`}>WhatsApp them</a>}
                    <Btn tone="light" onClick={() => void setEnquiryStatus({ data: { id: e.id, status: e.status === "new" ? "done" : "new" } }).then(() => { loadEnq(); window.dispatchEvent(new Event("studio-chat")); })}>{e.status === "new" ? "Mark done" : "Reopen"}</Btn>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      ) : (
      <div className="grid gap-3 lg:grid-cols-[20rem_1fr]">
        <Card className={`${key && "max-lg:hidden"} min-w-0`}>
          {isClient && <p className="mb-3 text-sm text-taupe">Choose who you want to write to. Your message reaches the {BRAND} team and we reply here.</p>}
          {!isClient && tab !== "board" && <input aria-label="Search" placeholder={tab === "team" ? "Search people" : "Search clients"} className={`${inputCls} mb-3`} value={filter} onChange={(e) => setFilter(e.target.value)} />}
          {rows.length === 0 ? <p className="text-sm text-taupe">{tab === "clients" ? "No client messages for you yet." : "Nobody here yet."}</p> : (
            <ul className="space-y-1">
              {rows.map((r) => (
                <li key={r.key}>
                  <button type="button" onClick={() => open(r.key)} aria-current={key === r.key ? "true" : undefined} className={`flex w-full items-start gap-2 rounded-xl p-3 text-left text-sm ${key === r.key ? "bg-ink/[0.07]" : "hover:bg-ink/5"}`}>
                    <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{r.title}</span><span className="block truncate text-xs text-taupe">{r.sub}</span>{r.lastText && <span className="mt-0.5 block truncate text-xs text-taupe">{r.lastText}</span>}</span>
                    {r.unread && <Dot />}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card className={`${!key && "max-lg:hidden"} flex min-h-[26rem] min-w-0 flex-col`}>
          {!key ? <p className="m-auto text-sm text-taupe">Pick a conversation to start.</p> : (
            <>
              <div className="mb-3 flex items-start justify-between gap-3 border-b border-ink/10 pb-3">
                <div className="min-w-0"><h2 className="truncate text-base font-bold">{conv?.title ?? "Loading…"}</h2><p className="text-xs text-taupe">{conv?.sub}</p></div>
                <Btn tone="light" className="lg:hidden" onClick={() => { setKey(null); void nav({ to: "/dashboard/messages", search: { c: undefined }, replace: true }); }}>Back</Btn>
              </div>
              {err && <div className="mb-3"><Notice>{err}</Notice></div>}
              <div role="log" aria-label="Conversation" className="min-h-0 flex-1 space-y-3 overflow-y-auto pr-1 max-lg:max-h-[50dvh] lg:max-h-[28rem]">
                {conv && conv.messages.length === 0 && <p className="text-sm text-taupe">No messages yet. Say hello.</p>}
                {conv?.messages.map((m) => (
                  <div key={m.id} className={`flex ${m.mine ? "justify-end" : ""}`}>
                    <div className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm ${m.mine ? "bg-ink text-cream" : "bg-surface ring-1 ring-ink/10"}`}>
                      <p className={`mb-0.5 text-[11px] font-semibold ${m.mine ? "text-cream/70" : "text-taupe"}`}>{m.mine ? "You" : m.by}{m.side === "client" && !m.mine ? " · client" : ""} · {when(m.at)}</p>
                      <Body text={m.text} />
                    </div>
                  </div>
                ))}
                <div ref={end} />
              </div>
              <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); void send(); }}>
                <textarea aria-label="Message" rows={2} maxLength={2000} className={`${inputCls} flex-1`} placeholder="Write a message. You can paste links." value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(); } }} />
                <Btn type="submit" disabled={busy || !text.trim()} className="self-end">Send</Btn>
              </form>
              <p className="mt-1 text-xs text-taupe">Links only, no file uploads.</p>
            </>
          )}
        </Card>
      </div>
      )}
    </>
  );
}
