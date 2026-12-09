import { describe, expect, it } from "vitest";
import { band, daysLeft, dueReminder, isDateOnly, todayNairobi, when } from "../dashboard/lib/renewals";

describe("renewal dates", () => {
  it("counts whole days between calendar dates", () => {
    expect(daysLeft("2026-12-15", "2026-12-08")).toBe(7);
    expect(daysLeft("2026-12-08", "2026-12-08")).toBe(0);
    expect(daysLeft("2026-12-06", "2026-12-08")).toBe(-2);
    expect(daysLeft("2027-01-01", "2026-12-31")).toBe(1);
  });
  it("uses Nairobi time for today", () => {
    expect(todayNairobi(new Date("2026-12-08T22:30:00Z"))).toBe("2026-12-09");
    expect(todayNairobi(new Date("2026-12-08T20:59:00Z"))).toBe("2026-12-08");
  });
  it("accepts only real dates", () => {
    expect(isDateOnly("2026-02-28")).toBe(true);
    expect(isDateOnly("2026-02-30")).toBe(false);
    expect(isDateOnly("28/02/2026")).toBe(false);
  });
  it("bands by urgency and words the time left", () => {
    expect([band(-1), band(0), band(7), band(8), band(30), band(31)]).toEqual(["expired", "urgent", "urgent", "soon", "soon", "ok"]);
    expect(when(1)).toBe("expires tomorrow");
    expect(when(0)).toBe("expires today");
    expect(when(12)).toBe("expires in 12 days");
    expect(when(-3)).toBe("expired 3 days ago");
  });
});

describe("reminder schedule", () => {
  const marks = [90, 30, 7, 1];
  it("sends nothing while far from expiry", () => expect(dueReminder(120, marks, [])).toBeNull());
  it("sends at the first mark", () => expect(dueReminder(90, marks, [])).toEqual({ fire: 90, mark: [90] }));
  it("sends only once per mark", () => expect(dueReminder(85, marks, [90])).toBeNull());
  it("sends the next mark when it is reached", () => expect(dueReminder(30, marks, [90])).toEqual({ fire: 30, mark: [30] }));
  it("sends one reminder, not several, when added already close to expiry", () => {
    expect(dueReminder(5, marks, [])).toEqual({ fire: 7, mark: [90, 30, 7] });
    expect(dueReminder(4, marks, [90, 30, 7])).toBeNull();
  });
  it("sends one expired reminder", () => {
    expect(dueReminder(-1, marks, [])).toEqual({ fire: -1, mark: [-1] });
    expect(dueReminder(-9, marks, [-1])).toBeNull();
  });
  it("works with the marks the owner chooses", () => expect(dueReminder(14, [14], [])).toEqual({ fire: 14, mark: [14] }));
});
