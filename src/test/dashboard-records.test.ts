import { describe, expect, it, vi } from "vitest";
vi.mock("@tanstack/react-start/server", () => ({ getCookie: () => undefined, setCookie: () => undefined, deleteCookie: () => undefined, getRequestHeader: () => undefined, getRequestIP: () => undefined }));
import { ALLOWED_FILE, escapeRe, normaliseUrl } from "../dashboard/server/records";

describe("records helpers", () => {
  it("adds https and trims web addresses", () => {
    expect(normaliseUrl("kamau.co.ke")).toBe("https://kamau.co.ke");
    expect(normaliseUrl(" http://a.co.ke/shop ")).toBe("http://a.co.ke/shop");
    expect(normaliseUrl("")).toBe("");
  });
  it("rejects things that are not web addresses", () => {
    expect(() => normaliseUrl("0712345678")).toThrow();
    expect(() => normaliseUrl("not a url")).toThrow();
  });
  it("escapes search text so it cannot be used as a pattern", () => {
    expect(new RegExp(escapeRe("a.b(c")).test("xa.b(cx")).toBe(true);
    expect(new RegExp(escapeRe(".*")).test("abc")).toBe(false);
  });
  it("allows documents and images but not programs", () => {
    expect(ALLOWED_FILE.test("application/pdf")).toBe(true);
    expect(ALLOWED_FILE.test("image/png")).toBe(true);
    expect(ALLOWED_FILE.test("application/x-msdownload")).toBe(false);
    expect(ALLOWED_FILE.test("text/html")).toBe(false);
  });
});
