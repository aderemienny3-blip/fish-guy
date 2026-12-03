"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { MANAGERS, requireAdmin } from "@/lib/admin/auth";
import { bail, str } from "@/lib/admin/format";
import { audit } from "@/lib/audit";
import { sendEmail } from "@/lib/notify";

const BACK = "/admin/music/submissions";
const site = () => process.env.NEXT_PUBLIC_SITE_URL || "";
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export async function publishSubmission(fd: FormData) {
  const admin = await requireAdmin(MANAGERS);
  const t = await db.track.findUnique({ where: { id: str(fd, "id") }, include: { artist: { select: { name: true, email: true } } } });
  if (!t || t.isPublished) redirect(BACK);
  if (!t!.isFreeToStream && !t!.isSuperfanOnly && (!t!.previewPath || t!.priceKobo <= 0)) bail(BACK, "A paid track needs a preview file and a price before it can go live.");
  await db.track.update({ where: { id: t!.id }, data: { isPublished: true, releasedAt: t!.releasedAt ?? new Date() } });
  await audit(admin, "Published artist upload", t!.title, t!.artist.name);
  if (t!.artist.email) {
    await sendEmail(t!.artist.email, `Your track "${t!.title}" is live`, `<div style="font-family:Arial,sans-serif;max-width:480px"><p>Good news. <strong>${esc(t!.title)}</strong> is now live on Fish Guy Sounds.</p><p><a href="${site()}/sounds/${t!.slug}">Open the track</a></p></div>`);
  }
  redirect(`${BACK}?saved=1`);
}

export async function declineSubmission(fd: FormData) {
  const admin = await requireAdmin(MANAGERS);
  const t = await db.track.findUnique({ where: { id: str(fd, "id") }, include: { artist: { select: { name: true, email: true } }, _count: { select: { orderItems: true, plays: true } } } });
  if (!t || t.isPublished) redirect(BACK);
  if (t!._count.orderItems > 0 || t!._count.plays > 0) bail(BACK, "This track already has plays or sales, so it cannot be removed.");
  const reason = str(fd, "reason").slice(0, 400);
  await db.track.delete({ where: { id: t!.id } });
  await audit(admin, "Declined artist upload", t!.title, reason || undefined);
  if (t!.artist.email) {
    await sendEmail(t!.artist.email, `About your track "${t!.title}"`, `<div style="font-family:Arial,sans-serif;max-width:480px"><p>Thank you for sending <strong>${esc(t!.title)}</strong>. We could not publish it this time.</p>${reason ? `<p>${esc(reason)}</p>` : ""}<p>You are welcome to fix it and upload again from your dashboard.</p></div>`);
  }
  redirect(`${BACK}?saved=1`);
}
