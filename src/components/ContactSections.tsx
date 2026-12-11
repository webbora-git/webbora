import { useEffect, useRef, useState, type FormEvent } from "react";
import { useSearch } from "@tanstack/react-router";
import { Clock, Globe, Headphones, Mail, Send } from "lucide-react";
import { paintings } from "@/lib/site-images";
import { contact, emailLink, inboxForMessage, whatsappLink } from "@/lib/contact";
import { PageArt, WhatsAppIcon } from "@/components/site-ui";
import { submitEnquiry } from "@/dashboard/api/messages.functions";

type Msg = { from: "us" | "you"; text: string };

const topics = ["I need a website", "I need a web app or system", "I have a question about pricing", "I need help with my project"];
const promises = [
  { i: Clock, k: "Quick replies", d: "Usually within a few minutes, and never later than 24 hours." },
  { i: Headphones, k: "Free support, any time", d: "Day or night, and it costs you nothing." },
  { i: Globe, k: "100% online", d: "We work with you wherever you are. No office visits needed." },
];
const next = [
  { k: "You message us", d: "Here in the chat, on WhatsApp or by email." },
  { k: "We reply", d: "Within minutes. We'll ask a few questions about what you need." },
  { k: "Free call and a fixed quote", d: "A short video call, then a clear price and timeline." },
];

/** Chat: the visitor writes here, then sends the conversation to the team on WhatsApp or by email. */
function Chat({ initial }: { initial?: string | undefined }) {
  // A button elsewhere on the site can hand over a first message. It appears as the visitor's own message, and the hand-off buttons are ready straight away.
  const [msgs, setMsgs] = useState<Msg[]>(() => [
    { from: "us", text: "Hi, karibu to Webbora. Tell us what you want to build, or pick one of the options below." },
    ...(initial ? [{ from: "you" as const, text: initial }, { from: "us" as const, text: "Thanks, got it. Add your name and any details, then send it to us on WhatsApp or by email below. We reply within minutes, and never later than 24 hours." }] : []),
  ]);
  const [text, setText] = useState("");
  const [name, setName] = useState("");
  const [typing, setTyping] = useState(false);
  const [ready, setReady] = useState(!!initial);
  const [contactInfo, setContactInfo] = useState(""), [trap, setTrap] = useState(""), [state, setState] = useState<"idle" | "sending" | "sent">("idle"), [err, setErr] = useState("");
  const list = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight, behavior: "smooth" }); }, [msgs, typing]);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const send = (raw: string) => {
    const v = raw.trim();
    if (!v) return;
    setMsgs((m) => [...m, { from: "you", text: v }]);
    setText("");
    if (ready || typing) return;
    setTyping(true);
    timer.current = setTimeout(() => {
      setTyping(false);
      setReady(true);
      setMsgs((m) => [...m, { from: "us", text: "Thanks, got it. Send it to us on WhatsApp or by email below and we'll reply within minutes, and never later than 24 hours." }]);
    }, 1100);
  };
  const onSubmit = (e: FormEvent) => { e.preventDefault(); send(text); };

  const yours = msgs.filter((m) => m.from === "you").map((m) => m.text).join("\n");
  const body = `${name.trim() ? `Hi Webbora, I'm ${name.trim()}.` : "Hi Webbora,"}\n\n${yours}`;
  const started = msgs.some((m) => m.from === "you");
  const inbox = inboxForMessage(yours);
  const subject = inbox === "support" ? "Support request" : inbox === "info" ? "General question" : "New project enquiry";

  const submit = async () => {
    setErr(""); setState("sending");
    const desk = inbox === "support" ? "support" : /\b(invoice|billing|payment)\b/i.test(yours) ? "finance" : "business";
    try {
      await submitEnquiry({ data: { name, contact: contactInfo, message: yours, desk, path: typeof location === "undefined" ? "/contact" : (document.referrer ? new URL(document.referrer).pathname : "/contact"), website: trap } });
      setState("sent"); setMsgs((m) => [...m, { from: "us", text: `Thank you${name.trim() ? `, ${name.trim()}` : ""}. Your message is with the team and we will reply on ${contactInfo.trim()} within minutes, and never later than 24 hours.` }]);
    } catch (e) { setState("idle"); setErr(e instanceof Error ? e.message : "Could not send. Try WhatsApp instead."); }
  };

  return (
    <div id="chat" className="chat-panel">
      <div className="chat-head">
        <span className="chat-avatar" aria-hidden="true">W</span>
        <div className="flex-1">
          <p className="font-medium leading-tight">Webbora team</p>
          <p className="flex items-center gap-1.5 text-[0.85rem] opacity-65"><span className="online-dot" />Online · replies within minutes</p>
        </div>
      </div>
      <div ref={list} className="chat-list" aria-live="polite">
        {msgs.map((m, i) => <div key={i} className="bubble" data-from={m.from}>{m.text}</div>)}
        {typing && <div className="bubble typing" data-from="us" aria-label="Webbora is typing"><span /><span /><span /></div>}
        {!started && (
          <div className="mt-2 flex flex-wrap gap-2">
            {topics.map((t) => <button key={t} type="button" className="topic-chip" onClick={() => send(t)}>{t}</button>)}
          </div>
        )}
        {ready && state !== "sent" && (
          <div className="fade-swap mt-2 w-full space-y-2">
            <input className="chat-input" type="text" inputMode="email" value={contactInfo} onChange={(e) => setContactInfo(e.target.value)} placeholder="Your phone number or email" aria-label="Your phone number or email" autoComplete="tel" maxLength={120} />
            <input tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 opacity-0" name="website" value={trap} onChange={(e) => setTrap(e.target.value)} />
            {err && <p role="alert" className="text-[0.85rem] text-red-600">{err}</p>}
            <button type="button" className="handoff" data-kind="send" disabled={state === "sending"} onClick={() => void submit()}><Send className="h-4 w-4" />{state === "sending" ? "Sending…" : "Send to the team"}</button>
          </div>
        )}
        {ready && (
          <div className="fade-swap mt-2 flex flex-wrap gap-2">
            <a className="handoff" data-kind="wa" href={whatsappLink(body)} target="_blank" rel="noopener noreferrer"><WhatsAppIcon className="h-4 w-4" />Send on WhatsApp</a>
            <a className="handoff" href={emailLink(subject, body, inbox)}><Mail className="h-4 w-4" />Email {contact.emails[inbox]}</a>
          </div>
        )}
      </div>
      <form className="chat-form" onSubmit={onSubmit}>
        <input className="chat-input chat-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" aria-label="Your name" autoComplete="name" maxLength={80} />
        <div className="flex gap-2">
          <input className="chat-input flex-1" value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a message…" aria-label="Message" maxLength={1000} />
          <button type="submit" className="chat-send" aria-label="Send message" disabled={!text.trim()}><Send className="h-4 w-4" /></button>
        </div>
      </form>
    </div>
  );
}

function Hero() {
  const { msg } = useSearch({ from: "/contact" });
  return (
    <section className="page-hero sec-pines">
      <PageArt img={paintings.clouds} shade="sec-pines-shade" />
      <div className="page-hero-body relative mx-auto w-[var(--site-w)] max-w-full pb-[clamp(2.5rem,4vw,3.5rem)]">
        <div className="mx-auto max-w-3xl text-center">
          <h1 className="reveal display-title mt-6">Let's talk about your project.</h1>
          <p className="reveal lede mx-auto mt-6 max-w-lg">Chat with us here, send a WhatsApp or write us an email. Whatever is easiest for you.</p>
        </div>
        <div className="mt-16 grid gap-5 lg:grid-cols-[1.25fr_0.75fr]">
          <div className="reveal"><Chat key={msg ?? ""} initial={msg} /></div>
          <div className="flex flex-col gap-4">
            <a href={whatsappLink(msg)} target="_blank" rel="noopener noreferrer" className="reveal contact-card" data-kind="wa">
              <span className="contact-icon" data-kind="wa"><WhatsAppIcon className="h-5 w-5" /></span>
              <div><p className="text-[1.15rem] font-medium tracking-tight">WhatsApp</p><p className="text-[0.9rem] opacity-65">Message us directly on WhatsApp.</p></div>
            </a>
            {([
              ["business", "New project", "Quotes and new work."],
              ["support", "Support", "Already a client? Help with your site."],
              ["info", "Info", "General, billing and privacy questions."],
            ] as const).map(([k, title, d]) => (
              <a key={k} href={emailLink(k === "support" ? "Support request" : k === "info" ? "General question" : "New project enquiry", msg ?? "Hi Webbora,", k)} className="reveal contact-card">
                <span className="contact-icon"><Mail className="h-5 w-5" /></span>
                <div><p className="text-[1.15rem] font-medium tracking-tight">{title}</p><p className="text-[0.9rem] opacity-65">{d} {contact.emails[k]}</p></div>
              </a>
            ))}
            <div className="reveal contact-promise">
              {promises.map(({ i: I, k, d }) => (
                <div key={k} className="flex items-start gap-3">
                  <span className="icon-chip icon-chip-sm"><I className="h-4 w-4" /></span>
                  <div><p className="font-medium">{k}</p><p className="text-[0.88rem] opacity-60">{d}</p></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Next() {
  return (
    <section className="mx-auto w-[var(--site-w)] max-w-full pb-[clamp(6rem,10vw,9rem)] pt-[clamp(4rem,8vw,7rem)]">
      <div className="mx-auto max-w-2xl text-center">
        <h2 className="reveal display-title">What happens next</h2>
      </div>
      <div className="mt-14 grid gap-4 md:grid-cols-3">
        {next.map((n, i) => (
          <article key={n.k} className="reveal glass-tile next-tile" style={{ transitionDelay: `${i * 110}ms` }}>
            <span className="glass-tile-num">{String(i + 1).padStart(2, "0")}</span>
            <div className="mt-6">
              <h3 className="text-[1.4rem] font-medium leading-tight tracking-tight">{n.k}</h3>
              <div className="mt-2 text-[0.95rem] leading-relaxed opacity-65">{n.d}</div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export function ContactSections() {
  return (<><Hero /><Next /></>);
}
