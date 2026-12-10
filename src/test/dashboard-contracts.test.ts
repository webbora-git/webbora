import { describe, expect, it } from "vitest";
import { buildTemplate, canonical, copyFrom, phaseTotal, similarity } from "../dashboard/lib/contracts";

describe("contract template", () => {
  it("splits each package into four phases that add up exactly", () => {
    for (const k of ["starter", "business"] as const) {
      const t = buildTemplate(k, "Acme");
      expect(t.phases).toHaveLength(4);
      expect(phaseTotal(t.phases)).toBe(k === "starter" ? 500000 : 1500000);
    }
    expect(phaseTotal(buildTemplate("starter", "A", 100001).phases)).toBe(100001);
  });
  it("puts UI design and mockups first", () => expect(buildTemplate("starter").phases[0]!.name).toMatch(/UI design and mockups/));
  it("copying clears progress and keeps amounts", () => {
    const t = buildTemplate("business", "A"); t.phases[0]!.status = "done"; t.phases[0]!.liveUrl = "https://x.co";
    const c = copyFrom(t, "B");
    expect(c.party.name).toBe("B"); expect(c.phases[0]!.status).toBe("pending"); expect(c.phases[0]!.liveUrl).toBe(""); expect(phaseTotal(c.phases)).toBe(phaseTotal(t.phases));
  });
  it("ranks same package and price first", () => {
    const want = { package: "starter" as const, total: 500000, clientId: "x" };
    expect(similarity(want, { package: "starter", total: 500000, clientId: "y", status: "draft" })).toBeGreaterThan(similarity(want, { package: "business", total: 1500000, clientId: "x", status: "signed" }));
  });
  it("fingerprint changes with wording but not progress", () => {
    const t = buildTemplate("starter", "A"), h = canonical(t);
    t.phases[0]!.progress = 50; expect(canonical(t)).toBe(h);
    t.phases[0]!.amount += 1; expect(canonical(t)).not.toBe(h);
  });
});
