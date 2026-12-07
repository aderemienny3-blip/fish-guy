import { db } from "@/lib/db";
import { runReviewRequests } from "@/lib/review-requests";
import { NextResponse } from "next/server";
import { GET as expireOrders } from "../expire-orders/route";
import { runReorderReminders, runUnpaidReminders } from "@/lib/reminders";
import { purgeRateHits } from "@/lib/rate-limit";

// One scheduled call does all the timed jobs. Call it every 5 minutes with: Authorization: Bearer $CRON_SECRET
// 1) release unpaid orders, 2) remind people who have not paid yet, 3) nudge customers who agreed to reorder reminders.
export async function GET(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const out: Record<string, unknown> = {};
  try { await db.storeSettings.upsert({ where: { id: 1 }, update: { lastCronAt: new Date() }, create: { id: 1, lastCronAt: new Date() } }); } catch (e) { out.heartbeat = { error: String(e) }; }
  try { out.expire = await (await expireOrders(req)).json(); } catch (e) { out.expire = { error: String(e) }; }
  try { out.unpaid = await runUnpaidReminders(); } catch (e) { out.unpaid = { error: String(e) }; }
  try { out.reorder = await runReorderReminders(); } catch (e) { out.reorder = { error: String(e) }; }
  try { out.reviews = await runReviewRequests(); } catch (e) { out.reviews = { error: String(e) }; }
  try { out.rateHits = await purgeRateHits(); } catch (e) { out.rateHits = { error: String(e) }; }
  return NextResponse.json(out);
}
