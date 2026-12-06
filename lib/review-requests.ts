import { db } from "@/lib/db";
import { sendEmail } from "@/lib/notify";
import { sendTemplateMessage, whatsappConfigured } from "@/lib/whatsapp";

export const REVIEW_AFTER_HOURS = 24;
export const REVIEW_STOP_AFTER_HOURS = 72;
const BATCH = 40;

/** True when a delivered order is old enough to ask for a review and not so old that it feels random. Pure. */
export function reviewDue(deliveredAt: Date, now = new Date()): boolean {
  const h = (now.getTime() - deliveredAt.getTime()) / 3_600_000;
  return h >= REVIEW_AFTER_HOURS && h <= REVIEW_STOP_AFTER_HOURS;
}

const site = () => process.env.NEXT_PUBLIC_SITE_URL ?? "";
const first = (name: string) => name.trim().split(/\s+/)[0] || "there";
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** One review request per delivered order, 24 to 72 hours after delivery. People who said STOP get the email only. */
export async function runReviewRequests(now = new Date()) {
  const rows = await db.order.findMany({
    where: {
      status: "DELIVERED",
      reviewRequestedAt: null,
      deliveredAt: { gte: new Date(now.getTime() - REVIEW_STOP_AFTER_HOURS * 3_600_000), lte: new Date(now.getTime() - REVIEW_AFTER_HOURS * 3_600_000) },
      reviews: { none: {} },
    },
    orderBy: { deliveredAt: "asc" },
    take: BATCH,
    select: { id: true, reference: true, contactName: true, contactEmail: true, contactPhone: true, deliveredAt: true },
  });
  let sent = 0;
  for (const o of rows) {
    if (!o.deliveredAt || !reviewDue(o.deliveredAt, now)) continue;
    const claim = await db.order.updateMany({ where: { id: o.id, reviewRequestedAt: null }, data: { reviewRequestedAt: now } });
    if (claim.count === 0) continue;
    const stopped = await db.messagingConsent.findFirst({ where: { phone: o.contactPhone, optedOutAt: { not: null } }, select: { phone: true } });
    if (whatsappConfigured() && !stopped) {
      await sendTemplateMessage(o.contactPhone, process.env.WHATSAPP_REVIEW_TEMPLATE || "fish_guy_review_request", [first(o.contactName)], o.reference, o.reference);
    }
    const link = `${site()}/review/${o.reference}`;
    await sendEmail(o.contactEmail, "How was your Fish Guy order?", `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:24px;background:#0A0A0A;color:#F5F1E6"><h2 style="color:#D4AF37;margin:0 0 12px">How was your order?</h2><p>Hi ${esc(first(o.contactName))}, thank you for ordering. It takes a minute to tell us how it went, and it helps other customers.</p><p><a href="${link}" style="display:inline-block;background:#D4AF37;color:#0A0A0A;padding:12px 18px;border-radius:8px;text-decoration:none;font-weight:bold">Rate my order</a></p></div>`);
    sent++;
  }
  return { checked: rows.length, sent };
}
