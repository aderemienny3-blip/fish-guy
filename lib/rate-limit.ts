import { headers } from "next/headers";
import { db } from "@/lib/db";

/** The visitor's IP address as Vercel reports it. Falls back to "unknown" (all unknowns share one bucket). */
export async function clientIp(): Promise<string> {
  const h = await headers();
  const raw = h.get("x-vercel-forwarded-for") || h.get("x-real-ip") || h.get("x-forwarded-for") || "";
  return raw.split(",")[0].trim().slice(0, 64) || "unknown";
}

/**
 * Allows `max` calls per `windowSec` seconds for this bucket and IP. Returns false once the limit is reached.
 * Stored in the database, so it works across Vercel's servers. If the database check fails, it lets the visitor through.
 */
export async function allow(bucket: string, max: number, windowSec: number): Promise<boolean> {
  try {
    const key = `${bucket}:${await clientIp()}`;
    const recent = await db.rateHit.count({ where: { key, createdAt: { gte: new Date(Date.now() - windowSec * 1000) } } });
    if (recent >= max) return false;
    await db.rateHit.create({ data: { key } });
    return true;
  } catch (e) {
    console.error("rate limit check failed", e);
    return true;
  }
}

/** Deletes old entries. Called from the 5-minute job. */
export async function purgeRateHits() {
  const r = await db.rateHit.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - 24 * 3600 * 1000) } } });
  return r.count;
}
