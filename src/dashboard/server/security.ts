import { randomBytes, scryptSync, timingSafeEqual, createHash } from "node:crypto";
import * as OTPAuth from "otpauth";
import QRCode from "qrcode";

export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
export const newToken = (bytes = 32) => randomBytes(bytes).toString("base64url");

export function hashPassword(pw: string): string {
  const salt = randomBytes(16);
  return `scrypt$${salt.toString("base64")}$${scryptSync(pw, salt, 64).toString("base64")}`;
}
export function verifyPassword(pw: string, stored: string): boolean {
  const [kind, s, h] = stored.split("$");
  if (kind !== "scrypt" || !s || !h) return false;
  const want = Buffer.from(h, "base64");
  const got = scryptSync(pw, Buffer.from(s, "base64"), want.length);
  return want.length === got.length && timingSafeEqual(want, got);
}
export const passwordProblem = (pw: string): string | null =>
  pw.length < 10 ? "Use at least 10 characters." : !/[a-z]/i.test(pw) || !/\d/.test(pw) ? "Use letters and at least one number." : null;
export const tempPassword = () => `${randomBytes(6).toString("base64url")}${Math.floor(10 + Math.random() * 90)}`;

const totp = (secret: string, label: string) => new OTPAuth.TOTP({ issuer: "Webbora Studio", label, algorithm: "SHA1", digits: 6, period: 30, secret: OTPAuth.Secret.fromBase32(secret) });
export const newTotpSecret = () => new OTPAuth.Secret({ size: 20 }).base32;
export const verifyTotp = (secret: string, code: string) => totp(secret, "x").validate({ token: code.replace(/\s/g, ""), window: 1 }) !== null;
export async function totpQr(secret: string, label: string) {
  const uri = totp(secret, label).toString();
  return { uri, qr: await QRCode.toDataURL(uri, { margin: 1, width: 220 }) };
}
export const newRecoveryCodes = () => Array.from({ length: 8 }, () => `${randomBytes(3).toString("hex")}-${randomBytes(3).toString("hex")}`);
