/** Money is kept as whole cents (integers), so adding and splitting never drifts. Everything is Kenyan shillings. */
export const MAX_CENTS = 100_000_000_000; // KES 1,000,000,000

/** Reads what a person typed ("12,500", "12500.50", "KES 1 200"). Returns cents, or null when it is not a clean amount. */
export function parseKes(input: string): number | null {
  const t = input.replace(/kes|ksh|\s/gi, "").replace(/,/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return null;
  const [whole = "0", frac = ""] = t.split(".");
  const cents = Number(whole) * 100 + Number(frac.padEnd(2, "0"));
  return Number.isSafeInteger(cents) && cents <= MAX_CENTS ? cents : null;
}
export function formatKes(cents: number): string {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(Math.round(cents));
  const whole = Math.floor(abs / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${sign}KES ${whole}.${String(abs % 100).padStart(2, "0")}`;
}
/** Plain number for an input box, no symbol or commas. */
export const toInput = (cents: number) => (cents % 100 === 0 ? String(cents / 100) : (cents / 100).toFixed(2));

export type Line = { description: string; qty: number; unit: number };
export const lineTotal = (l: Line) => Math.round(l.qty * l.unit);
export const invoiceTotal = (lines: Line[]) => lines.reduce((s, l) => s + lineTotal(l), 0);

export type Pay = { kind: "payment" | "refund"; amount: number };
export const netPaid = (pays: Pay[]) => pays.reduce((s, p) => s + (p.kind === "payment" ? p.amount : -p.amount), 0);

export type InvoiceState = "draft" | "void" | "paid" | "partial" | "overdue" | "unpaid";
/** Where an invoice stands. Overdue means unpaid money after the due date (the due day itself is still on time). */
export function invoiceState(status: "draft" | "issued" | "void", total: number, paid: number, dueOn: string, today: string): InvoiceState {
  if (status !== "issued") return status;
  if (paid >= total) return "paid";
  if (dueOn < today) return "overdue";
  return paid > 0 ? "partial" : "unpaid";
}
export const METHODS = { mpesa: "M-Pesa", bank: "Bank transfer", cash: "Cash", cheque: "Cheque", other: "Other" } as const;
export type Method = keyof typeof METHODS;
