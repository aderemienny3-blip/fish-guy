"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { MANAGERS, requireAdmin } from "@/lib/admin/auth";
import { nairaToKobo, str } from "@/lib/admin/format";
import { audit } from "@/lib/audit";
import { SYNC_STATUS } from "@/lib/sync";

export async function updateSync(fd: FormData) {
  const admin = await requireAdmin(MANAGERS);
  const id = str(fd, "id");
  const status = str(fd, "status");
  if (!(SYNC_STATUS as readonly string[]).includes(status)) redirect("/admin/sync");
  const quoteRaw = str(fd, "quote");
  const quoteKobo = quoteRaw ? nairaToKobo(quoteRaw) : null;
  if (quoteRaw && quoteKobo === null) redirect("/admin/sync?error=Enter+the+quote+in+naira.");
  const r = await db.syncRequest.findUnique({ where: { id }, select: { name: true, track: { select: { title: true } } } });
  if (!r) redirect("/admin/sync");
  await db.syncRequest.update({ where: { id }, data: { status, quoteKobo, note: str(fd, "note").slice(0, 600) || null } });
  await audit(admin, `Licence request ${status.toLowerCase()}`, r!.track.title, r!.name);
  redirect("/admin/sync?saved=1");
}
