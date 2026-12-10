/** One CSV cell. Quotes are doubled, and a cell starting with = + - @ gets a leading apostrophe so a spreadsheet will not run it as a formula. */
export function cell(v: unknown): string {
  let s = v === null || v === undefined ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
export const toCsv = (head: string[], rows: unknown[][]) => `﻿${[head, ...rows].map((r) => r.map(cell).join(",")).join("\r\n")}\r\n`;
export const cents = (n: number) => (n / 100).toFixed(2);
