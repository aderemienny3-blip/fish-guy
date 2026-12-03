"use server";

import crypto from "node:crypto";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { MANAGERS, requireAdmin } from "@/lib/admin/auth";
import { str } from "@/lib/admin/format";
import { audit } from "@/lib/audit";

const BACK = "/admin/music/invites";

export async function createInvite(fd: FormData) {
  const admin = await requireAdmin(MANAGERS);
  const label = str(fd, "label").slice(0, 80);
  const days = Math.min(60, Math.max(1, Math.round(Number(str(fd, "days")) || 14)));
  await db.artistInvite.create({ data: { token: crypto.randomBytes(18).toString("base64url"), label: label || "Artist invite", expiresAt: new Date(Date.now() + days * 86_400_000) } });
  await audit(admin, "Created artist invite link", label || "Artist invite");
  redirect(`${BACK}?saved=1`);
}

export async function deleteInvite(fd: FormData) {
  const admin = await requireAdmin(MANAGERS);
  const inv = await db.artistInvite.findUnique({ where: { id: str(fd, "id") }, select: { id: true, label: true, usedAt: true } });
  if (inv && !inv.usedAt) {
    await db.artistInvite.delete({ where: { id: inv.id } });
    await audit(admin, "Deleted artist invite link", inv.label);
  }
  redirect(BACK);
}
