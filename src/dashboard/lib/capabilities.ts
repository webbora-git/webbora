/** Every action a team member can be allowed to do. A role is a saved bundle of these; members can also get single ones on top. */
export const CAPABILITIES = {
  "clients.view": "View clients", "clients.edit": "Create and edit clients",
  "sites.view": "View projects and sites", "sites.edit": "Create and edit projects and sites",
  "domains.view": "View domains", "domains.edit": "Create and edit domains",
  "hosting.view": "View hosting and mailboxes", "hosting.edit": "Create and edit hosting and mailboxes",
  "credentials.reference.view": "View access-registry references", "credentials.reference.edit": "Edit access-registry references",
  "billing.view": "View invoices and balances", "billing.invoice.create": "Create draft invoices", "billing.invoice.issue": "Issue invoices and credit notes",
  "billing.payment.record": "Record payments", "billing.refund": "Issue refunds and write-offs", "billing.report": "View finance reports",
  "contracts.view": "View contracts", "contracts.edit": "Create and edit contracts",
  "maintenance.view": "View maintenance and incidents", "maintenance.edit": "Log and edit maintenance and incidents",
  "reminders.view": "See reminders for everyone", "team.view": "View team members", "team.manage": "Add, edit and suspend team members",
  "roles.manage": "Create and edit roles", "audit.view": "View the audit log", "analytics.view": "View site, usage and activity analytics",
  "messages.clients": "Answer client messages", "messages.route": "Choose who sees which client messages", "settings.manage": "Change settings",
  "records.delete": "Delete records (three-step sequence)", "export.run": "Export data", "ownership.transfer": "Transfer ownership",
  "portal.own": "See own client records",
} as const;
export type Capability = keyof typeof CAPABILITIES;
export const ALL_CAPABILITIES = Object.keys(CAPABILITIES) as Capability[];
export const isCapability = (s: string): s is Capability => s in CAPABILITIES;

export type Scope = "everything" | "assigned" | "own";
export type RoleDef = { key: string; name: string; summary: string; scope: Scope; require2fa: boolean; capabilities: Capability[]; builtin: boolean };

const view = (...a: string[]) => a.map((x) => `${x}.view`) as Capability[];
const ADMIN_CAPS = ALL_CAPABILITIES.filter((c) => c !== "ownership.transfer" && c !== "portal.own");

export const BUILTIN_ROLES: RoleDef[] = [
  { key: "owner", name: "Owner", summary: "Everything, including ownership and three-step delete", scope: "everything", require2fa: true, capabilities: ALL_CAPABILITIES.filter((c) => c !== "portal.own"), builtin: true },
  { key: "administrator", name: "Administrator", summary: "Runs the system day to day and sees every role's and client's view", scope: "everything", require2fa: true, capabilities: ADMIN_CAPS, builtin: true },
  { key: "account_manager", name: "Account manager", summary: "Clients, contracts and renewals", scope: "assigned", require2fa: false, capabilities: ["messages.clients", "clients.view", "clients.edit", "sites.view", "domains.view", "hosting.view", "contracts.view", "contracts.edit", "billing.view", "maintenance.view", "reminders.view"], builtin: true },
  { key: "project_manager", name: "Project manager", summary: "Projects, sites and maintenance schedules", scope: "assigned", require2fa: false, capabilities: ["messages.clients", "clients.view", "sites.view", "sites.edit", "maintenance.view", "maintenance.edit", "domains.view", "hosting.view"], builtin: true },
  { key: "developer", name: "Developer", summary: "Sites, maintenance work and access references for assigned sites", scope: "assigned", require2fa: false, capabilities: ["messages.clients", "sites.view", "sites.edit", "maintenance.view", "maintenance.edit", "credentials.reference.view", "domains.view", "hosting.view"], builtin: true },
  { key: "designer", name: "Designer", summary: "Sites and project files, no billing or access references", scope: "assigned", require2fa: false, capabilities: ["sites.view", "sites.edit", "clients.view"], builtin: true },
  { key: "domain_hosting_manager", name: "Domain and hosting manager", summary: "Domains, hosting, mailboxes and renewals", scope: "everything", require2fa: false, capabilities: ["clients.view", "sites.view", "domains.view", "domains.edit", "hosting.view", "hosting.edit", "reminders.view"], builtin: true },
  { key: "security_officer", name: "Security officer", summary: "Access registry, rotations, backups and offboarding", scope: "everything", require2fa: true, capabilities: ["clients.view", "sites.view", "credentials.reference.view", "credentials.reference.edit", "maintenance.view", "maintenance.edit", "team.view", "audit.view"], builtin: true },
  { key: "finance_manager", name: "Finance manager", summary: "Invoices, payments, credits, refunds and reports", scope: "everything", require2fa: true, capabilities: ["messages.clients", "clients.view", "billing.view", "billing.invoice.create", "billing.invoice.issue", "billing.payment.record", "billing.refund", "billing.report", "contracts.view", "export.run", "reminders.view"], builtin: true },
  { key: "billing_clerk", name: "Billing clerk", summary: "Draft invoices and record payments; no voids or refunds", scope: "everything", require2fa: false, capabilities: ["messages.clients", "clients.view", "billing.view", "billing.invoice.create", "billing.payment.record"], builtin: true },
  { key: "support_agent", name: "Support agent", summary: "Requests, incidents and notes; read-only on sites and clients", scope: "assigned", require2fa: false, capabilities: ["messages.clients", ...view("clients", "sites", "domains", "hosting"), "maintenance.view", "maintenance.edit"], builtin: true },
  { key: "sales", name: "Sales", summary: "Leads and quotes; read-only on existing clients", scope: "own", require2fa: false, capabilities: ["messages.clients", "clients.view", "clients.edit", "contracts.view"], builtin: true },
  { key: "auditor", name: "Auditor", summary: "Read-only on records, the ledger and logs", scope: "everything", require2fa: true, capabilities: [...view("clients", "sites", "domains", "hosting", "billing", "contracts", "maintenance", "team"), "credentials.reference.view", "audit.view", "billing.report", "reminders.view"], builtin: true },
  { key: "client_owner", name: "Client owner", summary: "Own sites, domains, invoices, contracts and requests", scope: "own", require2fa: false, capabilities: ["portal.own"], builtin: true },
  { key: "client_billing", name: "Client billing contact", summary: "Own invoices, balances and payment reminders", scope: "own", require2fa: false, capabilities: ["portal.own"], builtin: true },
  { key: "client_viewer", name: "Client viewer", summary: "Read-only on own sites, domains and renewals", scope: "own", require2fa: false, capabilities: ["portal.own"], builtin: true },
];
export const roleByKey = (key: string, custom: RoleDef[] = []) => BUILTIN_ROLES.find((r) => r.key === key) ?? custom.find((r) => r.key === key);
export const isClientRole = (key: string) => key.startsWith("client_");

/** The capabilities a member really has: their role's bundle plus any single grants. */
export function resolveCapabilities(role: RoleDef | undefined, extra: string[] = []): Set<Capability> {
  const s = new Set<Capability>(role?.capabilities ?? []);
  for (const e of extra) if (isCapability(e)) s.add(e);
  return s;
}
