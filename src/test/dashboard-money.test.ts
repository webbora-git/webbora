import { describe, expect, it } from "vitest";
import { formatKes, invoiceState, invoiceTotal, lineTotal, netPaid, parseKes, toInput } from "../dashboard/lib/money";

describe("typing amounts", () => {
  it("reads normal ways of typing shillings", () => {
    expect(parseKes("12500")).toBe(1250000);
    expect(parseKes("12,500.50")).toBe(1250050);
    expect(parseKes("KES 1 200")).toBe(120000);
    expect(parseKes("0.5")).toBe(50);
    expect(parseKes("7.05")).toBe(705);
  });
  it("refuses anything unclear", () => {
    for (const bad of ["", "abc", "-5", "1.234", "1,2,3x", "12..5", "1e5", "99999999999"]) expect(parseKes(bad)).toBeNull();
  });
  it("shows amounts the same way every time", () => {
    expect(formatKes(1250050)).toBe("KES 12,500.50");
    expect(formatKes(0)).toBe("KES 0.00");
    expect(formatKes(100000000)).toBe("KES 1,000,000.00");
    expect(formatKes(-5000)).toBe("-KES 50.00");
    expect(toInput(1250000)).toBe("12500");
    expect(toInput(1250050)).toBe("12500.50");
  });
});
describe("invoice maths", () => {
  it("adds lines exactly, with no floating point drift", () => {
    expect(lineTotal({ description: "x", qty: 3, unit: 1010 })).toBe(3030);
    expect(lineTotal({ description: "x", qty: 0.1, unit: 30 })).toBe(3);
    expect(invoiceTotal([{ description: "a", qty: 1, unit: 8500000 }, { description: "b", qty: 2, unit: 350050 }])).toBe(9200100);
  });
  it("nets refunds off payments", () => expect(netPaid([{ kind: "payment", amount: 5000 }, { kind: "payment", amount: 2500 }, { kind: "refund", amount: 1000 }])).toBe(6500));
});
describe("where an invoice stands", () => {
  const t = "2026-12-09";
  it("is paid, part paid, unpaid or overdue", () => {
    expect(invoiceState("issued", 1000, 1000, "2026-12-01", t)).toBe("paid");
    expect(invoiceState("issued", 1000, 400, "2026-12-20", t)).toBe("partial");
    expect(invoiceState("issued", 1000, 0, "2026-12-20", t)).toBe("unpaid");
    expect(invoiceState("issued", 1000, 400, "2026-12-08", t)).toBe("overdue");
  });
  it("counts the due day itself as on time", () => expect(invoiceState("issued", 1000, 0, t, t)).toBe("unpaid"));
  it("keeps draft and void as they are", () => {
    expect(invoiceState("draft", 1000, 0, "2020-01-01", t)).toBe("draft");
    expect(invoiceState("void", 1000, 0, "2020-01-01", t)).toBe("void");
  });
});
