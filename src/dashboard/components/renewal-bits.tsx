import { Chip } from "./ui";
import type { Band } from "../lib/renewals";

const TONE: Record<Band, "good" | "warn" | "bad" | "plain"> = { expired: "bad", urgent: "bad", soon: "warn", ok: "good" };
export const dayText = (days: number) => (days < 0 ? `Expired ${-days}d ago` : days === 0 ? "Today" : days === 1 ? "Tomorrow" : `${days} days`);
export const BandChip = ({ band, days }: { band: Band; days: number }) => <Chip tone={TONE[band]}>{dayText(days)}</Chip>;
export const niceDate = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
