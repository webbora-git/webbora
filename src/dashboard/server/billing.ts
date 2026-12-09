import { db } from "./db";
import { newId } from "./session";
import type { Line, Method } from "../lib/money";

export type InvoiceDoc = { _id: string; number: string | null; clientId: string; status: "draft" | "issued" | "void"; issuedOn: string | null; dueOn: string; items: Line[]; notes: string; total: number; voidReason: string; createdBy: string; createdAt: Date; updatedAt: Date };
export type PaymentDoc = { _id: string; invoiceId: string; clientId: string; kind: "payment" | "refund"; amount: number; paidOn: string; method: Method; reference: string; note: string; byId: string; byName: string; at: Date };

/** Next invoice number, INV-0001 and so on. Taken only when an invoice is issued, so drafts leave no gaps. */
export async function nextInvoiceNumber() {
  const r = await (await db()).collection<{ _id: string; n: number }>("counters").findOneAndUpdate({ _id: "invoice" }, { $inc: { n: 1 } }, { upsert: true, returnDocument: "after" });
  return `INV-${String(r?.n ?? 1).padStart(4, "0")}`;
}
export async function paymentsFor(invoiceIds: string[]) {
  const rows = await (await db()).collection<PaymentDoc>("payments").find({ invoiceId: { $in: invoiceIds } }).sort({ paidOn: 1, at: 1 }).toArray();
  const by = new Map<string, PaymentDoc[]>();
  for (const p of rows) by.set(p.invoiceId, [...(by.get(p.invoiceId) ?? []), p]);
  return by;
}
export const newPaymentId = newId;
