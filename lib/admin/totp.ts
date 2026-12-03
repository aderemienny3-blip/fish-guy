import crypto from "node:crypto";

// Standard authenticator-app codes (RFC 6238): 6 digits, 30 seconds, SHA-1. Works with Google Authenticator, Authy, Microsoft Authenticator, 1Password.
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function newTotpSecret(): string {
  const bytes = crypto.randomBytes(20);
  let bits = "";
  for (const b of bytes) bits += b.toString(2).padStart(8, "0");
  let out = "";
  for (let i = 0; i + 5 <= bits.length; i += 5) out += ALPHABET[parseInt(bits.slice(i, i + 5), 2)];
  return out;
}

function decode(secret: string): Buffer {
  let bits = "";
  for (const ch of secret.replace(/[\s=]/g, "").toUpperCase()) {
    const v = ALPHABET.indexOf(ch);
    if (v < 0) return Buffer.alloc(0);
    bits += v.toString(2).padStart(5, "0");
  }
  const bytes: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) bytes.push(parseInt(bits.slice(i, i + 8), 2));
  return Buffer.from(bytes);
}

export function totpAt(secret: string, step: number): string {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const h = crypto.createHmac("sha1", decode(secret)).update(counter).digest();
  const o = h[h.length - 1] & 0xf;
  const n = ((h[o] & 0x7f) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
  return String(n % 1_000_000).padStart(6, "0");
}

export const currentStep = (now = Date.now()) => Math.floor(now / 30_000);

/**
 * Checks a code against the current 30-second step and one either side (clock drift).
 * Returns the step that matched, or null. A step at or before `lastStep` is refused, so a code cannot be used twice.
 */
export function verifyTotp(secret: string, rawCode: string, lastStep: number | null, now = Date.now()): number | null {
  const code = rawCode.replace(/\D/g, "");
  if (code.length !== 6 || decode(secret).length === 0) return null;
  const cur = currentStep(now);
  for (const step of [cur, cur - 1, cur + 1]) {
    if (lastStep !== null && step <= lastStep) continue;
    const want = Buffer.from(totpAt(secret, step));
    const got = Buffer.from(code);
    if (want.length === got.length && crypto.timingSafeEqual(want, got)) return step;
  }
  return null;
}

export const groupKey = (s: string) => s.replace(/(.{4})/g, "$1 ").trim();
export const otpauthUrl = (email: string, secret: string) => `otpauth://totp/${encodeURIComponent(`Fish Guy:${email}`)}?secret=${secret}&issuer=Fish%20Guy&digits=6&period=30`;
