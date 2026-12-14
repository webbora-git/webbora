// The IBMS documentation. One source for the /docs page and docs/USER-GUIDE.md (run `npx tsx scripts/build-guide.ts` after editing).
// It describes the product only and never names the company that built it.
export type Shot = { file: string; alt: string };
export type Block =
  | { p: string }
  | { h3: string }
  | { ul: string[] }
  | { ol: string[] }
  | { note: string }
  | { table: { head: string[]; rows: string[][] } }
  | { shot: Shot };
export type DocSection = { id: string; h: string; blocks: Block[] };
export type DocGroup = { title: string; sections: DocSection[] };

const S = "/docs/screenshots/";
export const guideTitle = "IBMS documentation";
export const guideLede = "A complete walkthrough of the integrated business management system: what it does, why each part works the way it does, and how to use it day to day.";

export const groups: DocGroup[] = [
  {
    title: "The product",
    sections: [
      { id: "problem", h: "The problem and the idea", blocks: [
        { p: "Most growing businesses run their customer side on a patchwork: contacts in phones, deadlines in someone's head, invoices in a spreadsheet, agreements in email and decisions in WhatsApp groups. The same problems keep coming back." },
        { ul: [
          "**Things expire unnoticed.** A domain, a hosting plan or a licence lapses because nobody was reminded.",
          "**Nobody has the full picture.** To answer \"what do we owe this client and what do they owe us\" you ask three people.",
          "**Agreements drift.** The price and the dates were agreed in a meeting, then remembered differently by each side.",
          "**Access is all or nothing.** Either everyone sees everything, or the owner becomes the bottleneck.",
          "**Clients chase you.** They have no place to see their invoices, their contract or progress, so they call.",
        ] },
        { p: "IBMS keeps all of it in one private system. Every client has one record. Money is kept in Kenya shillings. Contracts are broken into phases and signed online. People see only what their role allows, every sensitive action is recorded, and clients get their own login so they stop having to ask." },
        { note: "IBMS is deliberately small and honest. It does not email anything out. Reminders and messages appear inside the system and on your phone, so nothing depends on an inbox." },
      ] },
      { id: "who", h: "Who uses it", blocks: [
        { table: { head: ["Audience", "What they want", "What IBMS gives them"], rows: [
          ["**Owner and administrators**", "See the whole business, set the rules, stay in control", "Every client and record, roles and permissions, who answers which client messages, reports, backups and the audit log"],
          ["**Team members** (account managers, project managers, developers, designers, finance, support)", "Do their part of the work without seeing what they do not need", "Only the clients assigned to them or only the areas their role covers, plus messaging with the team"],
          ["**Clients**", "See what they have paid for, what is due and how the work is going, and reach the company without chasing", "Their own login: invoices, contracts, shared files, maintenance updates and a support page"],
        ] } },
        { p: "One person has one sign-in. What they see is decided by their role, so the same system serves all three audiences without anyone getting more than they should." },
      ] },
      { id: "tour", h: "Product tour", blocks: [
        { p: "The menu on the left (Menu on a phone) leads to every area. Which items appear depends on your role." },
        { table: { head: ["Area", "What it is for"], rows: [
          ["Overview", "A summary of what needs attention: people, sessions, renewals coming up and recent activity"],
          ["Clients", "One record per client with contacts, projects, sites, renewals, access references, notes, files and a timeline"],
          ["Onboard a client", "One form that sets up a new client from the first meeting"],
          ["Renewals", "Everything that expires, soonest first"],
          ["Billing", "Invoices and payments"],
          ["Contracts", "Agreements split into phases, sent and signed online"],
          ["Maintenance", "A log of work done and incidents, with what the client may see"],
          ["Messages", "Notice board, private messages and client desks (Support for clients)"],
          ["Members and Roles", "Who can sign in and what they can do"],
          ["Reports", "Money outstanding, overdue and collected; exports and backup"],
          ["Analytics", "How the website and the system are used"],
          ["Audit log", "A permanent record of sensitive actions"],
        ] } },
        { shot: { file: S + "desktop-overview", alt: "The overview with summary cards, upcoming renewals and recent activity." } },
      ] },
    ],
  },
  {
    title: "Getting started",
    sections: [
      { id: "sign-in", h: "Signing in and your first day", blocks: [
        { p: "Open the sign-in page at `/dashboard/login`. The very first person to open a new installation creates the **owner** account. Everyone else is added by the owner or an administrator and is given a temporary password." },
        { ol: [
          "Enter your email and password.",
          "If you were given a temporary password you are asked to choose your own straight away. Use at least 10 characters with a number.",
          "If two-factor sign-in is on, enter the six-digit code from your authenticator app.",
        ] },
        { note: "Two-factor sign-in is strongly recommended. Until it is set up, a reminder is shown at the top of the screen. You can set it up at once or choose \"Remind me in 1 week\"; it keeps asking until it is on, but it never locks you out." },
        { p: "After repeated wrong passwords an account is locked for a short time, and every sign-in attempt is recorded." },
      ] },
      { id: "onboarding", h: "Onboarding a new client", blocks: [
        { p: "After the first meeting with a new client you have a lot to record: the company, the people and how to reach them, what they want built, when they want it, and the price you agreed. **Clients, then Onboard a client** takes all of it on one page and creates everything in one go, so nothing is forgotten." },
        { ol: [
          "**The client.** Name, type, whether it is still a lead or already agreed, and the company's contact details. For a company you can also record the registration number, KRA PIN and industry.",
          "**The people.** The first person is the main contact. Add as many people as you need, each with a role (CEO, CTO, finance) and as many phone numbers and emails as they gave you.",
          "**The project and timeline.** The project's name, what they asked for, the start and due dates, and your notes from the meeting.",
          "**Price and contract.** Type the agreed total in KES. A draft contract is created, split into four phases of 40, 30, 20 and 10 percent. Give each phase a due date, or use \"Spread evenly across the project dates\". Adjust what is included to match the agreement.",
          "**Their sign-in.** Tick the people from the client who should have a login and choose their access level. You are shown each temporary password once, to pass on yourself.",
          "**Your team.** Choose who looks after the client. They are given access and sent a message with a link, and you can post it on the notice board too.",
        ] },
        { shot: { file: S + "desktop-onboard", alt: "The onboarding form: the client first, then the people, project, price, sign-ins and team." } },
        { p: "The contract stays a draft until you review and send it. Anything you do not have permission for (for example creating logins) is skipped, and the result page tells you what was skipped. Everything can be changed later." },
        { h3: "How the client signs in" },
        { p: "Clients never sign themselves up. Each login you create is tied to one client, so that person can only ever see that client's records. They go to the same sign-in page, use the temporary password you gave them, and are asked to choose their own. Nothing is emailed to them, so share the password by phone or WhatsApp." },
        { h3: "Sharing a project with the team" },
        { p: "On any client record, **Share with team** gives chosen team members access and sends each a private message with a link to the record, with an optional note. A developer who has not been shared a client cannot see it at all." },
      ] },
    ],
  },
  {
    title: "Everyday work",
    sections: [
      { id: "clients", h: "Clients and contacts", blocks: [
        { p: "Every client has one record. Search by name, contact, phone, email, website, KRA PIN or registration number from the Clients page." },
        { shot: { file: S + "desktop-clients", alt: "The client list with search and a status filter." } },
        { p: "A client has a **status**: lead (still talking), active, paused or closed. Records are never deleted by accident: closing a client keeps all its history." },
        { h3: "The record" },
        { ul: [
          "**Overview:** details, company information and an at-a-glance count.",
          "**Contacts:** each person with a role, a main phone and email, and any number of other phones and emails. One person is the main contact.",
          "**Projects and sites:** what is being built, its dates and status, and the live and staging links.",
          "**Renewals:** domains, hosting and other items with expiry dates.",
          "**Access:** where credentials are kept (references only, never the passwords themselves).",
          "**Notes and files:** meeting notes and documents up to 3 MB. A file can be marked \"Show to client\" so it appears in the client's own login.",
          "**Timeline:** every change in order, with who made it.",
        ] },
        { shot: { file: S + "desktop-client-record", alt: "A client record with details and an at-a-glance panel." } },
        { shot: { file: S + "desktop-client-people", alt: "The People and sign-in tab: the team looking after the client and the client's own sign-ins, with Invite client and Reset password." } },
        { shot: { file: S + "desktop-client-contracts", alt: "The Contracts tab on a client record: create a contract from a package, or open one that exists." } },
      ] },
      { id: "renewals", h: "Renewals and reminders", blocks: [
        { p: "Domains, hosting, mailboxes and certificates each have an expiry date. The Renewals page groups what has expired, what is due within 7 days and what is due within 30 days, soonest first." },
        { shot: { file: S + "desktop-renewals", alt: "Renewals with expired, due in 7 days and due in 30 days counters." } },
        { ul: [
          "Add a renewal against a client, with its type, name and date.",
          "When it has been renewed, mark it renewed. Archive anything you no longer track.",
          "Reminders arrive as in-system notifications 90, 30, 7 and 1 days before the date, and each one fires once.",
        ] },
        { p: "Reminders are worked out whenever someone opens the system, so no background service has to be running." },
      ] },
      { id: "billing", h: "Billing: invoices and payments", blocks: [
        { p: "All amounts are in Kenya shillings and are typed by hand, so the numbers are always the ones you meant. Internally they are stored as whole cents to avoid rounding errors." },
        { shot: { file: S + "desktop-billing", alt: "Billing with outstanding, overdue and collected totals above the invoice list." } },
        { ol: [
          "**New invoice:** pick the client, add lines (description, quantity, price), and set the due date. It starts as a draft.",
          "**Issue it** when it is ready. An issued invoice stays on record and cannot be quietly changed; a mistaken one is voided with a reason.",
          "**Record payments** as they arrive (M-Pesa, bank, cash, cheque or other). Part payments are fine and the balance updates. A refund is recorded as its own entry.",
        ] },
        { p: "An invoice is automatically shown as unpaid, partly paid, paid or overdue from its payments and due date." },
        { shot: { file: S + "desktop-invoice", alt: "An issued invoice with its lines, total and balance, and the Record payment and Void buttons." } },
        { note: "Only drafts can be deleted, and only by people allowed to. Issued invoices and payments are never deleted." },
      ] },
      { id: "contracts", h: "Contracts", blocks: [
        { p: "A contract turns what was agreed into something both sides can point to. It is built from the price list, split into phases, sent to the client, signed online and then followed phase by phase." },
        { shot: { file: S + "desktop-contracts", alt: "The contracts list showing a draft and a signed contract." } },
        { ol: [
          "**Draft.** Start from a package or copy a similar earlier contract (the closest match by package, price and client is suggested). Edit the title, the client's name and address, what is included, the phases with their amounts and **due dates**, any monthly or yearly fees, and the terms.",
          "**Send.** The client is notified and can read it. You can withdraw it before it is signed.",
          "**Sign.** The client types their name, draws their signature and agrees. The signed wording is fingerprinted, so any later change to it can be detected.",
          "**Deliver.** Update each phase as it moves from not started to in progress to done, with a progress figure, a link to what is live and a note. The client is notified, and finishing a phase creates a draft invoice for its amount.",
        ] },
        { p: "Both sides can leave comments on a contract. If an agreement is replaced by a newer one, the old one is marked superseded and kept." },
        { shot: { file: S + "desktop-contract", alt: "A draft contract open for editing with included items and phases." } },
      ] },
      { id: "maintenance", h: "Maintenance and incidents", blocks: [
        { p: "A running log of work done and things that went wrong. Each entry has a kind, a severity and a status, and can be linked to a site. Entries marked **Show to the client** appear in the client's login, so they see what you did for them without seeing your private notes." },
        { shot: { file: S + "desktop-maintenance", alt: "The maintenance log." } },
      ] },
      { id: "messages", h: "Messages: notice board, team chat and client desks", blocks: [
        { p: "Messages is the in-house chat, so the conversation stays next to the records it is about." },
        { shot: { file: S + "desktop-messages", alt: "Messages with Notice board, Team and Client desks tabs." } },
        { table: { head: ["Tab", "What it is"], rows: [
          ["**Notice board**", "One public board that everyone on the team can read and post to"],
          ["**Team**", "Every colleague is listed. Open one to message them privately and see your history together. Only the two of you can read it."],
          ["**Client desks**", "Messages from clients, arranged by client and by desk (Support, Business, Finance)"],
          ["**Website enquiries**", "People who used the chat on the company website. They have no login, so you reply on the phone number or email they left and mark the enquiry done."],
        ] } },
        { p: "Messages are text. Links you paste become clickable, and there are no file uploads. A dot and a number beside Messages in the menu show conversations with something new." },
        { h3: "What clients see" },
        { p: "A client's menu item is called **Support**. It offers three desks: Support, Business and Finance. A client owner can write to all three, a billing contact to Finance and Support, and a viewer can read only. Clients never see the notice board or the team list. Every client message also reaches the owner and administrators." },
        { h3: "Deciding who answers what" },
        { p: "By default each role covers its usual desk (finance roles Finance, developers and support roles Support, sales Business) and sees every client. The owner and administrators can narrow this per person: on the person's card in Members, choose **Client messages**, pick the desks they cover, and choose whether they receive messages from all clients or only from clients you pick. If you name clients for someone (for example a developer who looks after one client), those clients' messages go only to that person, the owner and administrators, and not to the shared pool. The same choice can be made when you add a member." },
        { shot: { file: S + "desktop-members", alt: "Members, with each person's role and a Client messages button." } },
      ] },
      { id: "portal", h: "What your clients see", blocks: [
        { p: "A client signs in at the same address and sees only their own records. The menu is shorter and says Support instead of Messages." },
        { table: { head: ["Page", "Client owner", "Billing contact", "Viewer"], rows: [
          ["Overview with renewals", "Yes", "Yes", "Yes"],
          ["Invoices and payments", "Yes", "Yes", "No"],
          ["Contracts, signing and comments", "Yes", "No", "No"],
          ["Maintenance updates (those marked for them)", "Yes", "Yes", "No"],
          ["Files you have shared", "Yes", "Yes", "Yes"],
          ["Support desks", "All three", "Finance and Support", "Read only"],
        ] } },
        { p: "A client can never see another client's data. This is enforced on the server for every request, not only hidden in the menu." },
      ] },
    ],
  },
  {
    title: "Control and safety",
    sections: [
      { id: "members", h: "Members, roles and permissions", blocks: [
        { p: "Add a person from **Members**: name, email and a role. They receive a temporary password, shown once, that you pass on yourself. A role is a saved set of permissions, and a person's access is exactly what their role grants." },
        { shot: { file: S + "desktop-roles", alt: "Roles with their summaries." } },
        { table: { head: ["Role", "Typical use"], rows: [
          ["Owner", "Everything, including transferring ownership"],
          ["Administrator", "Everything except ownership transfer"],
          ["Account manager", "Clients, contracts and renewals for assigned clients"],
          ["Project manager", "Projects, sites and maintenance for assigned clients"],
          ["Developer, Designer", "Sites and files for assigned clients; no billing"],
          ["Finance manager, Billing clerk", "Invoices, payments and reports"],
          ["Domain and hosting manager", "Domains, hosting and renewals"],
          ["Support agent, Sales", "Client messages for their desk"],
          ["Security officer, Auditor", "Access references, the audit log and backups"],
          ["Client owner, billing contact, viewer", "Client logins limited to one client"],
        ] } },
        { ul: [
          "A role either reaches **every client** or only the clients **assigned** to the person.",
          "You can give one person an **extra permission** without changing their role, but only one you hold yourself.",
          "You can create your **own roles** for anything the built-in ones do not cover.",
          "**Suspend** stops a sign-in at once without deleting anything. **Reset password** issues a new temporary one.",
        ] },
      ] },
      { id: "reports", h: "Reports, exports and backup", blocks: [
        { p: "Reports shows what is outstanding, how overdue it is by age, what was billed and collected over the last six months, and where contracts stand. Any list can be downloaded as a spreadsheet file, and the owner can download a complete backup of the data." },
        { shot: { file: S + "desktop-reports", alt: "Reports with outstanding and overdue totals and a six-month table." } },
      ] },
      { id: "analytics", h: "Analytics", blocks: [
        { p: "Four views: how the company website is used, how the system itself is used, who uses it, and the activity log. It is built to respect visitors: no cookies, no personal profiles, bots and \"Do Not Track\" visitors are skipped, and a visitor is only a daily anonymous fingerprint. Records are discarded after two years." },
      ] },
      { id: "audit", h: "Audit log and security", blocks: [
        { p: "Every sensitive action is written to the audit log with who did it, what it was, who it concerned, when and from which address. Entries cannot be edited or removed." },
        { shot: { file: S + "desktop-audit-log", alt: "The audit log." } },
        { shot: { file: S + "desktop-security", alt: "Your Security page: notifications on this device, two-factor sign-in, your password and where you are signed in." } },
        { ul: [
          "**Passwords** are stored only as salted hashes. Temporary passwords are shown once.",
          "**Sessions** are listed on your Security page and any of them can be ended there. Suspending someone ends their sessions.",
          "**Re-checking your password.** Sensitive actions (members, roles, deleting, exports) ask for your password again if you have not signed in within the last 30 minutes.",
          "**Two-factor** codes work with any authenticator app, with recovery codes for a lost phone.",
          "**Access references** record where a credential is kept, never the credential.",
          "**Deleting** is deliberately hard. Only a client, a contract or a draft invoice can be deleted, only by someone given that permission, in three steps: ask, type the exact name, then confirm with your password. The deletion itself is logged.",
        ] },
      ] },
      { id: "notifications", h: "Notifications", blocks: [
        { p: "The bell at the top of the screen shows reminders and events that concern you: renewals coming up, a new client message, a contract sent, signed or commented on, a phase updated. Each links to the place where you can act. There is no email, so check the bell or install the app on your phone." },
      ] },
      { id: "phone", h: "On a phone", blocks: [
        { p: "Every page stacks into one column on a small screen with the same actions as on a computer. A bar at the bottom holds Menu and your first pages; Menu opens the full list. The Back button of your phone closes an open menu, list or dialog first instead of leaving the page." },
        { shot: { file: S + "mobile-overview", alt: "The overview on a phone with the bottom bar." } },
        { shot: { file: S + "mobile-billing", alt: "Billing on a phone." } },
        { shot: { file: S + "mobile-messages", alt: "Messages on a phone." } },
        { p: "You can install it like an app. On Android open the browser menu and choose Install app or Add to Home screen. On iPhone tap Share in Safari and choose Add to Home Screen. It then opens straight into the system." },
      ] },
    ],
  },
  {
    title: "Reference",
    sections: [
      { id: "decisions", h: "Key decisions and trade-offs", blocks: [
        { table: { head: ["Decision", "Why", "What it costs"], rows: [
          ["No email sending", "Nothing depends on a mail service, and no message can end up in spam", "Passwords and replies to website visitors are passed on by hand; staff check the bell"],
          ["Amounts are typed, in KES only", "The figure on the invoice is exactly the figure you chose", "No automatic currency conversion or price lists"],
          ["Records are kept, not deleted", "History and money trails stay trustworthy", "Deleting is a deliberate three-step action"],
          ["Permissions are checked on the server", "Hiding a button is not security", "Every feature needs an explicit permission"],
          ["Messages are text and links", "Simple, safe and private", "Documents are shared through Files, not chat"],
          ["Reminders computed when the system is opened", "No background service to keep running", "A reminder appears the next time someone opens it"],
        ] } },
      ] },
      { id: "limits", h: "Limits and what comes next", blocks: [
        { ul: [
          "Files are limited to 3 MB each and common document, image and archive types.",
          "A person has one role. Extra permissions can be added individually.",
          "Notifications are inside the system only.",
          "Payments are recorded by hand. There is no live M-Pesa connection yet.",
          "Backups are downloaded on request. Scheduled backups are planned.",
        ] },
      ] },
      { id: "glossary", h: "Glossary", blocks: [
        { table: { head: ["Term", "Meaning"], rows: [
          ["Client", "A company or person you do work for; one record holds everything about them"],
          ["Desk", "A queue of client messages: Support, Business or Finance"],
          ["Phase", "One stage of a contract, with its own amount, due date and progress"],
          ["Role", "A saved set of permissions"],
          ["Scope", "Whether a role reaches every client or only assigned ones"],
          ["Assigned", "A team member who has been given access to a client"],
          ["Draft", "Not yet final: an invoice or contract that can still be changed"],
          ["Superseded", "A contract replaced by a newer one and kept for the record"],
          ["Audit log", "The permanent record of sensitive actions"],
          ["Temporary password", "A one-time password shown once; its owner must change it at first sign-in"],
        ] } },
      ] },
    ],
  },
];

export const guide: DocSection[] = groups.flatMap((g) => g.sections);
