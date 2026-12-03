import crypto from "node:crypto";

// A short-lived cookie that says "this person passed the password step, now ask for the code".
export const PENDING_COOKIE = "fg_admin_2fa";
export const PENDING_SECONDS = 5 * 60;

const secret = () => {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 16) throw new Error("AUTH_SECRET is missing or too short.");
  return `fg-admin-2fa:${s}`;
};
const mac = (p: string) => crypto.createHmac("sha256", secret()).update(p).digest("base64url");

export function signPending(uid: string): string {
  const payload = Buffer.from(JSON.stringify({ uid, exp: Date.now() + PENDING_SECONDS * 1000 })).toString("base64url");
  return `${payload}.${mac(payload)}`;
}

export function verifyPending(token: string): string | null {
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const a = Buffer.from(sig);
  const b = Buffer.from(mac(payload));
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const { uid, exp } = JSON.parse(Buffer.from(payload, "base64url").toString());
    return typeof uid === "string" && typeof exp === "number" && exp > Date.now() ? uid : null;
  } catch {
    return null;
  }
}
