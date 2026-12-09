import { describe, expect, it } from "vitest";
import * as OTPAuth from "otpauth";
import { ALL_CAPABILITIES, BUILTIN_ROLES, isCapability, resolveCapabilities, roleByKey } from "@/dashboard/lib/capabilities";
import { hashPassword, newRecoveryCodes, newTotpSecret, passwordProblem, sha256, verifyPassword, verifyTotp } from "@/dashboard/server/security";

describe("roles and capabilities", () => {
  it("has the sixteen planned roles with unique keys", () => {
    expect(BUILTIN_ROLES).toHaveLength(16);
    expect(new Set(BUILTIN_ROLES.map((r) => r.key)).size).toBe(16);
  });
  it("only uses capabilities that exist", () => {
    for (const r of BUILTIN_ROLES) for (const c of r.capabilities) expect(isCapability(c), `${r.key}: ${c}`).toBe(true);
  });
  it("owner has everything except client portal; administrator lacks ownership transfer", () => {
    const owner = resolveCapabilities(roleByKey("owner"));
    const admin = resolveCapabilities(roleByKey("administrator"));
    expect(owner.has("ownership.transfer")).toBe(true);
    expect(admin.has("ownership.transfer")).toBe(false);
    expect(admin.has("records.delete")).toBe(true);
    expect(ALL_CAPABILITIES.filter((c) => c !== "portal.own" && !admin.has(c))).toEqual(["ownership.transfer"]);
  });
  it("client roles hold only the own-records capability", () => {
    for (const k of ["client_owner", "client_billing", "client_viewer"]) expect([...resolveCapabilities(roleByKey(k))]).toEqual(["portal.own"]);
  });
  it("a billing clerk can record payments but not refund or void", () => {
    const c = resolveCapabilities(roleByKey("billing_clerk"));
    expect(c.has("billing.payment.record")).toBe(true);
    expect(c.has("billing.refund")).toBe(false);
    expect(c.has("billing.invoice.issue")).toBe(false);
  });
  it("designers never see access references or billing", () => {
    const c = resolveCapabilities(roleByKey("designer"));
    expect(c.has("credentials.reference.view")).toBe(false);
    expect(c.has("billing.view")).toBe(false);
  });
  it("extra grants are added and unknown ones ignored", () => {
    const c = resolveCapabilities(roleByKey("support_agent"), ["billing.view", "made.up"]);
    expect(c.has("billing.view")).toBe(true);
    expect(c.size).toBe(resolveCapabilities(roleByKey("support_agent")).size + 1);
  });
  it("roles that handle money, access or logs require two-factor", () => {
    for (const k of ["owner", "administrator", "finance_manager", "security_officer", "auditor"]) expect(roleByKey(k)?.require2fa, k).toBe(true);
  });
});

describe("passwords, two-factor and recovery codes", () => {
  it("hashes and verifies a password and rejects a wrong one", () => {
    const h = hashPassword("Correct-horse-9");
    expect(h).not.toContain("Correct-horse-9");
    expect(verifyPassword("Correct-horse-9", h)).toBe(true);
    expect(verifyPassword("correct-horse-9", h)).toBe(false);
    expect(hashPassword("Correct-horse-9")).not.toBe(h);
  });
  it("enforces the password rules", () => {
    expect(passwordProblem("short1")).toMatch(/10/);
    expect(passwordProblem("longpasswordnodigits")).toMatch(/number/);
    expect(passwordProblem("long-enough-pass-1")).toBeNull();
  });
  it("accepts the current authenticator code and rejects another", () => {
    const secret = newTotpSecret();
    const good = new OTPAuth.TOTP({ algorithm: "SHA1", digits: 6, period: 30, secret: OTPAuth.Secret.fromBase32(secret) }).generate();
    expect(verifyTotp(secret, good)).toBe(true);
    expect(verifyTotp(secret, good === "000000" ? "111111" : "000000")).toBe(false);
  });
  it("makes eight distinct recovery codes that hash to different values", () => {
    const codes = newRecoveryCodes();
    expect(codes).toHaveLength(8);
    expect(new Set(codes.map(sha256)).size).toBe(8);
  });
});
