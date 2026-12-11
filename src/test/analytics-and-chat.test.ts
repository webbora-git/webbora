import { describe, expect, it } from "vitest";
import { BOT, cleanPath, deviceOf, lastDays, refHost } from "../dashboard/lib/analytics";
import { contextMessage } from "../lib/contact";
import { plans, PACKAGES } from "../lib/pricing";

describe("analytics helpers", () => {
  it("keeps only the path, without query, fragment or trailing slash", () => { expect(cleanPath("/about/?utm=x#top")).toBe("/about"); expect(cleanPath("")).toBe("/"); });
  it("recognises bots and devices", () => { expect(BOT.test("Googlebot/2.1")).toBe(true); expect(BOT.test("HeadlessChrome")).toBe(true); expect(deviceOf("Mozilla/5.0 (iPhone)")).toBe("mobile"); expect(deviceOf("Mozilla/5.0 (Windows NT 10.0)")).toBe("desktop"); });
  it("treats the own host as direct", () => { expect(refHost("https://www.webbora.co.ke/x", "webbora.co.ke")).toBe(""); expect(refHost("https://www.google.com/", "webbora.co.ke")).toBe("google.com"); expect(refHost("nonsense", "x")).toBe(""); });
  it("lists the last days in order, ending today", () => { const d = lastDays(3, "2026-12-10"); expect(d).toEqual(["2026-12-08", "2026-12-09", "2026-12-10"]); });
});

describe("chat hand-off message", () => {
  it("names the page and what the button promised", () => {
    expect(contextMessage("/", "Get started", "Starter Website plan, KES 5,000")).toBe("Hi Webbora, I'm on your home page (Starter Website plan, KES 5,000) and I'd like to start a project.");
    expect(contextMessage("/how-we-work", "Book a free call")).toContain("how we work page");
    expect(contextMessage("/portfolio", "Start a project", "Hodii")).toContain("(Hodii)");
    expect(contextMessage("/unknown")).toContain("your site");
  });
});

describe("pricing", () => {
  it("has a KES 50,000+ tier that contracts start from", () => {
    expect(plans[2]!.p).toBe("50,000+"); expect(plans[2]!.pre).toBe("From KES"); expect(PACKAGES.custom.cents).toBe(5000000);
  });
});
