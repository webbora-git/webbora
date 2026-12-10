import { describe, expect, it } from "vitest";
import { cell, cents, toCsv } from "../dashboard/lib/csv";

describe("csv", () => {
  it("quotes commas, quotes and newlines", () => { expect(cell('a,"b"')).toBe('"a,""b"""'); expect(cell("x\ny")).toBe('"x\ny"'); });
  it("defuses spreadsheet formulas", () => { for (const f of ["=1+1", "+1", "-1", "@SUM(A1)"]) expect(cell(f)).toBe(`'${f}`); });
  it("handles empty values and numbers", () => { expect(cell(null)).toBe(""); expect(cell(5)).toBe("5"); expect(cents(250050)).toBe("2500.50"); });
  it("starts with a byte-order mark and uses CRLF", () => { const c = toCsv(["A", "B"], [[1, "x"]]); expect(c.startsWith("﻿A,B\r\n1,x\r\n")).toBe(true); });
});
