import { Chip } from "./ui";
import type { InvoiceState } from "../lib/money";

const TONE: Record<InvoiceState, "good" | "warn" | "bad" | "plain"> = { paid: "good", partial: "warn", unpaid: "plain", overdue: "bad", draft: "plain", void: "bad" };
const LABEL: Record<InvoiceState, string> = { paid: "Paid", partial: "Part paid", unpaid: "Unpaid", overdue: "Overdue", draft: "Draft", void: "Void" };
export const StateChip = ({ state }: { state: InvoiceState }) => <Chip tone={TONE[state]}>{LABEL[state]}</Chip>;
