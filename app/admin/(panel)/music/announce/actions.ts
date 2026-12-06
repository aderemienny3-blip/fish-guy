"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { MANAGERS, requireAdmin } from "@/lib/admin/auth";
import { audit } from "@/lib/audit";
import { bail, str } from "@/lib/admin/format";
import { BROADCAST_TEMPLATE, MAX_PER_SEND, broadcastRecipients } from "@/lib/broadcast";
import { sendTemplateMessage, whatsappConfigured } from "@/lib/whatsapp";
import { siteUrl } from "@/lib/seo";

const BACK = "/admin/music/announce";

/** Tell customers who agreed to offers about a track. Anyone who already got this announcement is skipped, so it is safe to press again for the rest. */
export async function announceTrack(fd: FormData) {
  const admin = await requireAdmin(MANAGERS);
  const id = str(fd, "trackId");
  if (!whatsappConfigured()) bail(BACK, "WhatsApp is not set up yet. Add WHATSAPP_TOKEN and WHATSAPP_PHONE_ID first.");
  if (fd.get("confirm") !== "yes") bail(BACK, "Tick the box to confirm you want to send.");
  const track = await db.track.findFirst({ where: { id, isPublished: true }, select: { id: true, slug: true, title: true, artist: { select: { name: true } } } });
  if (!track) bail(BACK, "That track is not published.");

  const ref = `announce:${track.id}`;
  const [{ recipients }, already] = await Promise.all([
    broadcastRecipients(null),
    db.messageLog.findMany({ where: { ref, ok: true }, select: { to: true } }),
  ]);
  const done = new Set(already.map((a) => a.to));
  const todo = recipients.filter((c) => !done.has(c.phone));
  const batch = todo.slice(0, MAX_PER_SEND);
  if (batch.length === 0) bail(BACK, "Nobody left to send to. Either no one agreed to offers, or everyone eligible already has this one.");

  const message = `New on Fish Guy Sounds: ${track.title} by ${track.artist.name}. Listen: ${siteUrl()}/sounds/${track.slug}`.slice(0, 300);
  let sent = 0, failed = 0;
  for (let i = 0; i < batch.length; i += 5) {
    const results = await Promise.all(batch.slice(i, i + 5).map((c) => sendTemplateMessage(c.phone, BROADCAST_TEMPLATE(), [c.name.split(" ")[0] || "there", message], undefined, ref)));
    for (const r of results) r.ok ? sent++ : failed++;
  }
  if (sent > 0) await db.track.update({ where: { id: track.id }, data: { announcedAt: new Date() } });
  await audit(admin, "Announced track", track.id, `${track.title}: ${sent} sent, ${failed} failed`);
  redirect(`${BACK}?sent=${sent}&failed=${failed}&left=${Math.max(0, todo.length - batch.length)}`);
}
