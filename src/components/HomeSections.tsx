import { useEffect, useRef, useState, type CSSProperties , Fragment } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Check, ChevronRight, Plus, X } from "lucide-react";
import { paintings, products } from "@/lib/site-images";
import { featured, more } from "@/lib/portfolio";
import { Star, TrendingUp } from "lucide-react";
import { Badge, SiteButton, SplitBtn, useCardStack } from "@/components/site-ui";
import { experienceYears } from "@/lib/site-facts";


/* ---------------- content ---------------- */
const principles = [
  { k: "Speed", v: "Starter websites can go live in one to two weeks." },
  { k: "Growth", v: "You can start small and add features as you grow." },
  { k: "Price", v: "Prices are fair and fixed before we start work." },
];

const solutions = [
  { k: "Websites", h: "Websites", n: "any business that wants customers to find it online", lead: "Most customers look you up on their phone before they call you or walk into your shop. If you don't have a website, or yours is old and hard to read on a phone, a lot of them will just go to someone else.", d: "We build you a website that shows clearly what you sell, what it costs and how to reach you. Customers can find you, trust you and message you on WhatsApp straight away, even at 10pm when you're asleep.", img: products.websites, tags: ["Landing pages", "Business sites", "Online shops"] },
  { k: "Web apps", h: "Web apps", n: "businesses that take bookings, orders or payments from customers", lead: "Ready-made software is built for everybody, so it never quite fits your business. You end up changing the way you work to suit the tool, or you keep doing half of it by hand.", d: "We build a web app around the way you already work. Your customers can log in, book, pay and follow their orders from their phones, and you can see everything that's happening in one place.", img: products.webapps, tags: ["Portals", "Booking", "Payments"] },
  { k: "Systems", h: "Management systems", n: "shops, schools, clinics and companies with stock, staff or fees to keep track of", lead: "The problem is that you have sales in one notebook, stock in a spreadsheet, orders coming in on WhatsApp and accounts in Excel, and none of them talk to each other. You spend hours chasing numbers and you still can't be sure which ones are right.", d: "We build you one management system that keeps your stock, sales, staff, customers and payments together, M-Pesa included. You can see how the business is doing without having to call three different people.", img: products.systems, tags: ["Stock control", "Customers", "M-Pesa"] },
  { k: "Automation", h: "Dashboards and automation", n: "teams that lose hours every week to reports and follow-ups", lead: "Someone on your team spends hours every Monday copying numbers from different places into the same weekly report, and by the time you read it, it's already out of date.", d: "We set it up so the report builds itself and lands on your phone. We can also send your customers reminders and follow-ups for you, so your team can spend that time on real work.", img: products.ai, tags: ["Reports", "Automation", "Integrations"] },
];

const bottlenecks = [
  { k: "Reports done by hand", c: "Every week someone exports data to Excel, copies it into another sheet and fixes the formatting, and the boss still gets the numbers late.", tags: ["Excel exports", "Copy and paste", "Late numbers"], fix: "We build dashboards that update themselves" },
  { k: "Too many tools", c: "You use spreadsheets, WhatsApp groups and a few different apps that don't talk to each other, so the same thing gets typed in two or three times.", tags: ["Five apps", "Retyping", "Mistakes"], fix: "We connect everything into one system" },
  { k: "Orders that get lost", c: "An order comes in on WhatsApp, someone forwards it, someone else writes it down, and sometimes it never reaches the person who should act on it.", tags: ["Forwarded chats", "Lost orders", "Waiting"], fix: "We send every order straight to the right person" },
  { k: "Two different numbers", c: "The manager has one figure and the accountant has another, and the meeting turns into an argument about whose number is right.", tags: ["Two numbers", "Guessing", "Arguments"], fix: "We keep all the numbers in one place" },
];

const stats = [
  { n: 120, s: "+", l: "Projects delivered" },
  { n: experienceYears, s: " years", l: "Years building websites and systems" },
  { n: 98, s: "%", l: "of our clients come back to work with us again" },
  { n: 24, s: "h", l: "Longest we take to reply" },
];


const plans = [
  { t: "Starter Website", p: "5,000", pre: "KES", d: "A simple website that gets your business online, so customers can find you and contact you.", f: ["Up to 5 pages", "Designed for your brand", "Works well on phones", "Contact form and WhatsApp button", "Ready in 1 to 2 weeks"] },
  { t: "Business Website", p: "15,000", pre: "KES", d: "A bigger website that can show your products, bookings or listings, and that you can update yourself.", f: ["Up to 10 pages", "Connects to a database", "You can edit the content yourself", "Google search setup and visitor stats", "Ready in 3 to 5 weeks"], key: "Connects to a database", featured: true },
  { t: "Web App / System", p: "Custom", pre: "", d: "Software built around the way your business actually runs. We agree the price with you after a call.", f: ["Logins and staff roles", "Dashboards and reports", "M-Pesa and other integrations", "Support after launch"] },
];

const faqs = [
  { q: "How long does a project take?", a: "A starter website of up to 5 pages takes 1 to 2 weeks. A business website of up to 10 pages takes 3 to 5 weeks. Web apps and management systems usually take 6 to 12 weeks, depending on what you need." },
  { q: "Do I own the code and design?", a: "Yes. Once you've paid in full, all of it is yours." },
  { q: "Can you work with my existing system?", a: "Yes. We can connect to the tools, databases and payment services you already use, or help you move off the old ones." },
  { q: "What happens after launch?", a: "You can sign up for a monthly support plan. It covers hosting, security updates, backups and any new features you want to add." },
  { q: "How do payments work?", a: "Normally it's 40% to start, 40% when you approve the design and 20% when we launch. For bigger systems we split the payments into milestones." },
];

/* ---------------- helpers ---------------- */
function useCountUp() {
  const ref = useRef<HTMLDivElement>(null);
  const [go, setGo] = useState(false);
  const [t, setT] = useState(0);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e?.isIntersecting && setGo(true), { threshold: 0.35 });
    if (ref.current) io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!go) return;
    let raf = 0; const s = performance.now();
    const f = (n: number) => { const p = Math.min(1, (n - s) / 1800); setT(1 - Math.pow(1 - p, 4)); if (p < 1) raf = requestAnimationFrame(f); };
    raf = requestAnimationFrame(f); return () => cancelAnimationFrame(raf);
  }, [go]);
  return { ref, t };
}

/* ---------------- 1. Studio + principles (the painted valley now lives in the hero) ---------------- */
function Manifesto() {
  return (
    <section className="relative mx-auto w-[var(--site-w)] max-w-full mt-[clamp(4rem,8vw,7rem)] pb-[clamp(6rem,10vw,9rem)]">
      <div className="grid gap-5 md:grid-cols-3">
        {principles.map((p, i) => (
          <div key={p.k} className="reveal glass-tile" style={{ transitionDelay: `${i * 120}ms` }}>
            <div className="flex items-center justify-between"><span className="glass-tile-num">{String(i + 1).padStart(2, "0")}</span><span className="glass-tile-chip">{p.k}</span></div>
            <p className="mt-14 text-[clamp(1.4rem,2.2vw,1.9rem)] font-medium leading-tight tracking-tight">{p.v}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ---------------- 2. Products — stacked premium cards with scroll snap ---------------- */
function Solutions() {
  const stackRef = useCardStack();
  return (
    <section id="products" className="panel sec-day">
      <div className="relative mx-auto w-[var(--site-w)] max-w-full py-[clamp(6rem,11vw,10rem)]">
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="reveal display-title">Our Products</h2>
          <p className="reveal lede mx-auto mt-6 max-w-xl">Here are the four kinds of software we build, and the problems each one solves.</p>
        </div>
        <div ref={stackRef} className="prod-stack mt-[clamp(3rem,6vw,5rem)]">
          {solutions.map((x, i) => (
            <Fragment key={x.k}>{i > 0 && <div className="prod-veil" aria-hidden="true" style={{ "--i": i } as CSSProperties} />}<article className="prod-card" data-tone={i} style={{ "--i": i } as CSSProperties}>
              <div className="prod-card-copy">
                <div className="flex items-start justify-between gap-4">
                  <span className="prod-card-num" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                  <span className="prod-card-kicker"><span className="prod-card-dot" />{x.k}</span>
                </div>
                <h3 className="prod-card-title">{x.h}</h3>
                <p className="prod-card-lead">{x.lead} <span className="day-muted">{x.d}</span></p>
                <div className="prod-card-foot">
                  <p className="prod-card-meta"><span>Best for</span>{x.n}</p>
                  <SplitBtn>Start a project</SplitBtn>
                </div>
              </div>
              <div className="prod-card-media">
                <img src={x.img.src} alt={x.img.alt} width={1600} height={1200} loading="lazy" />
                <div className="prod-card-tags">{x.tags.map((t) => <span key={t} className="prod-tag">{t}</span>)}</div>
                <span className="prod-card-count" aria-hidden="true">{i + 1} / {solutions.length}</span>
              </div>
            </article></Fragment>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- 4. Bottlenecks — rainbow-edged panel ---------------- */
function Bottlenecks() {
  return (
    <section className="mx-auto w-[var(--site-w)] max-w-full pb-[clamp(4rem,7vw,6rem)] pt-[clamp(6rem,10vw,9rem)]">
      <div className="iris-panel">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="reveal display-title">Our Solutions</h2>
          <p className="reveal lede mx-auto mt-5 max-w-md">These are the problems we see most often in businesses, and how we fix each one.</p>
        </div>
        <div className="mt-14 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {bottlenecks.map((b, i) => (
            <article key={b.k} className="reveal opp-card group" data-featured={i === 1} style={{ transitionDelay: `${i * 100}ms` }}>
              <div className="flex items-center justify-between text-[0.8rem] font-medium opacity-55"><span>Problem {String(i + 1).padStart(2, "0")}</span><span>Sound familiar?</span></div>
              <h3 className="mt-8 text-[1.6rem] font-medium leading-tight tracking-tight">{b.k}</h3>
              <p className="mt-3 text-[0.95rem] leading-relaxed opacity-70">{b.c}</p>
              <p className="mt-8 text-[0.8rem] font-medium opacity-55">What you see</p>
              <div className="mb-8 mt-2 flex flex-wrap gap-1.5">{b.tags.map((t) => <span key={t} className="tag-soft">{t}</span>)}</div>
              <div className="opp-foot mt-auto flex items-end justify-between gap-4 pt-6">
                <div><p className="text-[0.8rem] opacity-55">What we do</p><p className="mt-1 font-medium">{b.fix}</p></div>
                <span className="sq-btn"><ChevronRight className="h-4 w-4" /></span>
              </div>
            </article>
          ))}
        </div>
        <div className="reveal mt-12 flex justify-center"><SplitBtn>Tell us how you work</SplitBtn></div>
      </div>
    </section>
  );
}

/* ---------------- 5. Numbers — live tracker card ---------------- */
function Stats() {
  const { ref, t } = useCountUp();
  const [projects, years, returning, reply] = stats as [typeof stats[0], typeof stats[0], typeof stats[0], typeof stats[0]];
  const minis = [projects, years, reply];
  return (
    <section className="mx-auto w-[var(--site-w)] max-w-full pb-[clamp(5rem,9vw,8rem)]">
      <div ref={ref} className="reveal iris-frame">
        <div className="tracker grid gap-6 lg:grid-cols-[1.15fr_1fr] lg:gap-10">
          <div className="flex flex-col justify-between gap-10 p-1 lg:p-4">
            <div>
              <h2 className="text-[clamp(2rem,4vw,3.5rem)] font-medium leading-[1.02] tracking-tight"><span className="text-iris">Our Numbers</span> so far</h2>
              <p className="lede mt-4 max-w-md">Every client gets a link where they can follow their project. Here's where we are as a company so far.</p>
            </div>
            <div className="grid grid-cols-3 gap-4">
              {minis.map((x) => (
                <div key={x.l} className="mini-stat">
                  <div className="text-[clamp(1.75rem,3.4vw,3rem)] font-medium leading-none tracking-tight tabular-nums">{Math.round(x.n * t)}<span className="opacity-40">{x.s}</span></div>
                  <p className="mt-2 text-[0.85rem] opacity-60">{x.l}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="live-panel">
            <div className="flex items-center justify-between text-[0.85rem] font-medium"><span className="flex items-center gap-2"><span className="live-dot" />So far</span><span className="opacity-75">All projects</span></div>
            <div className="live-big mt-[clamp(3rem,7vw,6rem)] tabular-nums">{Math.round(returning.n * t)}<span>{returning.s}</span></div>
            <p className="mt-3 text-[1.05rem] font-medium">{returning.l}</p>
            <div className="live-bar mt-6"><span style={{ width: `${returning.n * t}%` }} /></div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------- 6. Work — framed experience cards ---------------- */
function Work() {
  return (
    <section id="work" className="mx-auto w-[var(--site-w)] max-w-full pb-[clamp(7rem,12vw,11rem)]">
      <div className="mx-auto max-w-2xl text-center">
        <h2 className="reveal display-title">Our Work</h2>
        <p className="reveal lede mx-auto mt-5 max-w-md">These are real businesses using what we built for them. Click one to see what we built.</p>
      </div>
      <div className="mt-16 grid gap-5 md:grid-cols-3 lg:gap-6">
        {featured.map((w, i) => (
          <Link key={w.name} to="/portfolio" className="reveal exp-card group" data-offset={i === 1} style={{ transitionDelay: `${i * 120}ms` }}>
            <div className="exp-media">
              <img src={w.img.src} alt={w.img.alt} width={1536} height={1024} loading="lazy" />
              <div className="relative flex h-full flex-col justify-between p-5">
                <div className="flex items-center justify-between"><Badge tone="glass">{w.kind}</Badge><span className="exp-arrow"><ArrowUpRight className="h-4 w-4" /></span></div>
                <div>
                  <h3 className="text-[1.75rem] font-medium leading-tight tracking-tight">{w.name}</h3>
                  <p className="mt-1 opacity-80">{w.lead}</p>
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>
      <div className="reveal mt-14 flex justify-center"><SplitBtn to="/portfolio">All case studies</SplitBtn></div>
    </section>
  );
}

/* ---------------- 8. Pricing — dark ---------------- */
function Pricing() {
  return (
    <section id="pricing" className="panel sec-day">
      <div className="relative mx-auto w-[var(--site-w)] max-w-full py-[clamp(6rem,11vw,10rem)]">
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="reveal display-title">Our Pricing</h2>
          <p className="reveal lede mx-auto mt-6 max-w-md">Every project starts with a short call and a fixed quote, so you know what you're paying for and when.</p>
        </div>
        <div className="mt-16 grid gap-4 md:grid-cols-3 lg:gap-5">
          {plans.map((p, i) => (
            <div key={p.t} className="reveal price-day" data-featured={!!p.featured} style={{ transitionDelay: `${i * 120}ms` }}>
              <div className="flex items-center justify-between"><span className="plan-muted text-[0.9rem] font-medium">{p.t}</span>{p.featured && <span className="badge" data-tone="paper">Most popular</span>}</div>
              <div className="mt-14 flex items-baseline gap-2"><span className="plan-muted text-[0.9rem]">{p.pre}</span><span className="text-[clamp(2.75rem,4.4vw,3.75rem)] font-medium leading-none tracking-tight">{p.p}</span></div>
              <p className="plan-muted mt-3 text-[0.95rem]">{p.d}</p>
              <ul className="plan-list mt-8 flex-1">
                {p.f.map((f) => <li key={f} data-key={"key" in p && p.key === f}>{f}<Check className="h-4 w-4 opacity-50" /></li>)}
              </ul>
              <div className="mt-10"><SplitBtn>Get started</SplitBtn></div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- 8b. Reviews — endless marquee ---------------- */
const reviewQuotes: Record<string, { q: string; who: string; role: string; win: string }> = {
  "Midnight News": { q: "The team understood what we wanted from the first meeting. The site is fast and clean, and readers keep telling us how easy it is to use.", who: "Daniel Otieno", role: "Editor", win: "Fast loading" },
  "Elite Wood Furniture": { q: "Customers can now see our furniture and place orders from their phones. We get fewer calls and more orders, and the dashboard makes it easy to keep track of everything.", who: "Grace Wanjiru", role: "Owner", win: "More online orders" },
  "Hodii": { q: "They built what we described and then added things we hadn't thought of. The agent verification and the search both work very well. Good team to work with.", who: "Brian Kamau", role: "Founder", win: "Verified agents" },
  "Mwangi Transporters": { q: "Our clients can track their cargo themselves now, so we get far fewer calls asking where the truck is. We are happy with the system.", who: "Peter Mwangi", role: "Operations", win: "Fewer calls" },
  "Kilimani Dry Cleaners": { q: "Customers book and pay by M-Pesa before they even come in. It has made our work much easier, and the team fixed anything we asked for quickly.", who: "Amina Hassan", role: "Co-owner", win: "M-Pesa bookings" },
  "Eastlands Movers": { q: "The quote page works well. We now get bookings with the date already chosen, and Webbora delivered on the day they promised.", who: "Kevin Ouma", role: "Manager", win: "Online quotes" },
  "Tropika Juice Co.": { q: "Our shops now order on their own. The setup was quick and the team explained everything clearly.", who: "Faith Njeri", role: "Founder", win: "Shops order online" },
  "Tumaini Foundation": { q: "The website tells our story well and giving is easy. Donors can now see where their money goes.", who: "Joseph Kiprono", role: "Director", win: "Online donations" },
  "Smash Burger House": { q: "Orders go straight to the kitchen now, so there is a lot less shouting over the phone at lunchtime. It is simple to use and the staff learned it quickly.", who: "Ali Mohamed", role: "Owner", win: "Orders to kitchen" },
  "Limuru Greens": { q: "We know what to pack before the day starts, so we waste less produce. Customers also like choosing their own delivery day.", who: "Mercy Achieng", role: "Co-founder", win: "Less waste" },
};
const reviews = [...featured, ...more].filter((c) => reviewQuotes[c.name]).map((c) => ({ company: c.name, ...reviewQuotes[c.name]! }));

function Reviews() {
  const loop = [...reviews, ...reviews];
  return (
    <section className="reviews-sec" aria-label="Client reviews">
      <div className="mx-auto max-w-3xl px-5 text-center">
        <h2 className="reveal display-title">What our clients say</h2>
        
      </div>
      <div className="reviews-viewport mt-10">
        <div className="reviews-track">
          {loop.map((r, i) => (
            <figure key={i} className="review-card" aria-hidden={i >= reviews.length}>
              <div className="flex items-center justify-between gap-3">
                <div className="review-stars" aria-label="5 out of 5 stars">{Array.from({ length: 5 }).map((_, s) => <Star key={s} className="h-4 w-4" />)}</div>
                <span className="review-win"><TrendingUp className="h-3.5 w-3.5" />{r.win}</span>
              </div>
              <blockquote className="review-q">“{r.q}”</blockquote>
              <figcaption className="review-foot">
                <span className="review-avatar" aria-hidden="true">{r.who.split(" ").map((w) => w[0]).join("")}</span>
                <span><span className="block font-medium">{r.who}</span><span className="block text-[0.85rem] opacity-60">{r.role} · {r.company}</span></span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- 9. FAQ — painted clouds ---------------- */
export function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section className="sec-clouds">
      <img src={paintings.clouds.src} alt={paintings.clouds.alt} width={1920} height={1088} loading="lazy" className="sec-clouds-img" />
      <div className="relative mx-auto w-[var(--site-w)] max-w-full">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="reveal display-title">Frequently asked questions</h2>
        </div>
        <div className="mx-auto mt-14 flex max-w-3xl flex-col gap-3">
          {faqs.map((f, i) => (
            <div key={f.q} className="faq-card" data-open={open === i}>
              <SiteButton id={`faq-question-${i}`} className="faq-q" aria-expanded={open === i} aria-controls={`faq-answer-${i}`} onClick={() => setOpen((current) => current === i ? null : i)}>
                <span className="mr-5 text-[0.85rem] tabular-nums opacity-40">{String(i + 1).padStart(2, "0")}</span>
                <span className="flex-1 text-left">{f.q}</span>
                <span className="faq-icon" aria-hidden="true">{open === i ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}</span>
              </SiteButton>
              <div id={`faq-answer-${i}`} className="faq-a" role="region" aria-labelledby={`faq-question-${i}`} aria-hidden={open !== i}><div><p className="pb-6 pl-[3.6rem] pr-14 text-[1rem] leading-relaxed opacity-65">{f.a}</p></div></div>
            </div>
          ))}
        </div>
        <div className="reveal mt-14 text-center">
          <p className="text-[clamp(1.25rem,2vw,1.6rem)] font-medium tracking-tight">Still not sure about something? Talk to one of our engineers.</p>
          <div className="mt-6 flex justify-center"><SplitBtn>Book a free call</SplitBtn></div>
        </div>
      </div>
    </section>
  );
}

export function HomeSections() {
  return (
    <>
      <Manifesto />
      <Solutions />
      <div className="band-mist">
        <Bottlenecks />
        <Stats />
        <Work />
      </div>
      <Pricing />
      <Reviews />
      <Faq />
    </>
  );
}
