import { ChatLink } from "@/components/site-ui";
import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { contact } from "@/lib/contact";

type Block = { h: string; p: string[] };

/** One legal page: painted gradient header on top, numbered sections below. */
function LegalPage({ title, lede, updated, wash, blocks }: { title: string; lede: string; updated: string; wash: "peaks" | "pines"; blocks: Block[] }) {
  return (
    <>
      <div className={`legal-bg legal-bg-${wash}`} aria-hidden="true">
        <div className="legal-wash" />
        <div className="sec-pines-shade" />
        <div className="grain absolute inset-0" />
      </div>
      <section className={`page-hero legal-hero sec-pines legal-hero-${wash}`}>
        <div className="page-art" aria-hidden="true" />
        <div className="page-hero-body relative mx-auto w-[var(--site-w)] max-w-full pb-[clamp(2.5rem,4vw,3.5rem)]">
          <div className="mx-auto max-w-3xl text-center">
            <h1 className="reveal display-title mt-6">{title}</h1>
            <p className="reveal lede mx-auto mt-6 max-w-lg">{lede}</p>
            <p className="reveal mt-4 text-[0.85rem] opacity-60">Last updated: {updated}</p>
          </div>
        </div>
      </section>
      <section className="legal-body mx-auto w-[var(--site-w)] max-w-full pb-14 lg:pb-20">
        <div className="mx-auto grid max-w-3xl gap-5">
          {blocks.map((b, n) => (
            <div key={b.h} className="reveal footer-panel legal-glass rounded-2xl p-6 sm:p-8">
              <h2 className="font-display text-[1.35rem] font-semibold tracking-tight">{n + 1}. {b.h}</h2>
              {b.p.map((t, i) => (
                <p key={i} className="footer-muted mt-3 text-[0.95rem] leading-relaxed">{t}</p>
              ))}
            </div>
          ))}
          <div className="reveal footer-panel legal-glass rounded-2xl p-6 text-center sm:p-8">
            <p className="footer-muted text-[0.95rem]">For questions about this document, please contact us.</p>
            <ChatLink label="Contact us" className="btn-dark btn-compact mt-5">Contact us<ArrowRight className="btn-arrow h-4 w-4" /></ChatLink>
          </div>
        </div>
      </section>
    </>
  );
}

const company = "Webbora";

export function TermsSections() {
  return (
    <LegalPage
      wash="peaks"
      title="Terms of Service"
      lede={`These terms govern the services ${company} provides to its clients and the use of this website.`}
      updated="16 November 2026"
      blocks={[
        { h: "Acceptance of terms", p: [
          `By engaging ${company} ("we", "us", "our") for any service, or by using this website, you ("the Client") agree to be bound by these Terms of Service. If you do not agree, please do not use our services or this website.`,
          "Where a signed quotation or service agreement contains terms that differ from these, the signed document prevails for that project.",
        ] },
        { h: "Services", p: [
          "We design and develop websites, web applications, integrated business management systems, online shops and related digital solutions. The scope, deliverables, fees and timelines for each engagement are set out in a written quotation accepted by the Client before work begins.",
          "Any work outside the agreed scope is treated as a change request. We will confirm the effect on cost and delivery dates in writing, and proceed only after the Client approves.",
        ] },
        { h: "Fees and payment", p: [
          "Unless otherwise stated in the quotation, a non-refundable deposit is due before work starts, with the balance payable on completion and before final handover or launch.",
          "Payments are accepted by M-Pesa and bank transfer. Invoices are payable within seven (7) days of issue. We may suspend work or withhold delivery while any amount is overdue.",
          "Fees for completed and delivered project phases are non-refundable. Prices are quoted in Kenya Shillings and are subject to applicable taxes.",
        ] },
        { h: "Timelines and client obligations", p: [
          "We will use reasonable efforts to meet the timelines in the quotation. Delivery dates depend on the Client supplying content, materials, access and feedback when requested. Delays on the Client's side extend the timeline accordingly.",
          "The Client is responsible for the accuracy of all information and content supplied, and warrants that it holds all rights, licences and consents needed for us to use that content.",
        ] },
        { h: "Intellectual property", p: [
          "On receipt of full payment, ownership of the final deliverables created specifically for the Client, including design and custom code, transfers to the Client.",
          "We retain ownership of our pre-existing tools, frameworks, libraries and know-how, and grant the Client a non-exclusive, perpetual licence to use them as part of the deliverables. Third-party software, fonts and media remain subject to their own licences.",
          "Unless the Client objects in writing, we may display completed work in our portfolio and marketing materials.",
        ] },
        { h: "Hosting, third-party services and support", p: [
          "Where a project relies on third-party services such as hosting, domain registrars, payment providers or messaging platforms, those services are governed by their providers' terms. We are not liable for their outages, pricing changes or policies.",
          "Each project includes a support period stated in the quotation, covering the correction of defects in the delivered work. New features and changes after that period are quoted separately.",
        ] },
        { h: "Confidentiality", p: [
          "Each party will keep confidential any non-public business, technical or financial information received from the other, and use it only for the purpose of the engagement, except where disclosure is required by law.",
        ] },
        { h: "Warranties and limitation of liability", p: [
          "We warrant that our services will be performed with reasonable skill and care. Apart from this, our services and this website are provided \"as is\", without any other warranties, express or implied.",
          "To the maximum extent permitted by law, we are not liable for any indirect, incidental or consequential loss, including loss of profit, revenue, data or business opportunity. Our total liability in connection with any engagement is limited to the fees paid by the Client for that engagement.",
        ] },
        { h: "Termination", p: [
          "Either party may terminate an engagement by written notice if the other materially breaches these terms and does not remedy the breach within fourteen (14) days. On termination, the Client pays for all work performed up to the termination date.",
        ] },
        { h: "Governing law and disputes", p: [
          "These terms are governed by the laws of the Republic of Kenya. The parties will first try to resolve any dispute through good-faith discussion. Disputes that cannot be resolved this way fall under the exclusive jurisdiction of the courts of Kenya.",
        ] },
        { h: "Changes to these terms", p: [
          `We may update these terms from time to time. The current version is always published on this page with its effective date. Questions about these terms may be sent to ${contact.emails.info}.`,
        ] },
      ]}
    />
  );
}

export function PrivacySections() {
  return (
    <LegalPage
      wash="pines"
      title="Privacy Policy"
      lede={`How ${company} collects, uses and protects personal data, in line with the Kenya Data Protection Act, 2019.`}
      updated="16 November 2026"
      blocks={[
        { h: "Who we are", p: [
          `${company} is a web design and development company based in Kenya. For the purposes of the Data Protection Act, 2019, we are the data controller for personal data collected through this website and our client engagements.`,
        ] },
        { h: "Information we collect", p: [
          "Information you provide: your name, phone number, email address, business details and any information you share when you contact us by WhatsApp, email or the forms on this website, or when you engage us for a project.",
          "Information collected automatically: limited technical data such as pages visited, device and browser type, and approximate location, used to operate and improve the website. We do not use advertising trackers.",
        ] },
        { h: "How we use your information", p: [
          "We process personal data to respond to enquiries, prepare quotations, deliver and support our services, issue invoices, meet legal and accounting obligations, and keep this website secure and working well.",
          "Our lawful bases are the performance of a contract, compliance with legal obligations, our legitimate business interests, and your consent where required.",
        ] },
        { h: "Sharing and disclosure", p: [
          "We do not sell or rent personal data. We share it only with service providers that help us operate, such as hosting, email and payment providers, under appropriate confidentiality obligations, or where disclosure is required by law.",
          "Communications through WhatsApp, email providers and M-Pesa are also subject to those providers' own privacy policies.",
        ] },
        { h: "Data retention", p: [
          "We keep personal data only as long as needed for the purposes above, including any period required by tax, accounting or other legal obligations. After that, it is securely deleted or anonymised.",
        ] },
        { h: "Data security", p: [
          "We use reasonable technical and organisational measures to protect personal data against unauthorised access, loss or misuse. No method of transmission over the internet is completely secure, but we work to protect your information.",
        ] },
        { h: "Your rights", p: [
          "Under the Data Protection Act, 2019, you have the right to be informed about the use of your data, to access it, to request correction or deletion, to object to processing, and to data portability where applicable.",
          `To exercise any of these rights, contact us at ${contact.emails.info}. You may also lodge a complaint with the Office of the Data Protection Commissioner (ODPC).`,
        ] },
        { h: "Changes to this policy", p: [
          "We may update this policy from time to time. The current version, with its effective date, is always published on this page.",
        ] },
      ]}
    />
  );
}
