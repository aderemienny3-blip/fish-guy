"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { MANAGERS, requireAdmin } from "@/lib/admin/auth";
import { audit } from "@/lib/audit";
import { bail, nairaToKobo, str } from "@/lib/admin/format";

const BACK = "/admin/music/rewards";

export async function saveReward(fd: FormData) {
  const admin = await requireAdmin(MANAGERS);
  const raw = str(fd, "amount") || "0";
  const kobo = nairaToKobo(raw);
  if (kobo === null || kobo < 0 || kobo > 5_000_000) bail(BACK, "Enter an amount between ₦0 and ₦50,000. Use 0 to switch rewards off.");
  await db.storeSettings.upsert({ where: { id: 1 }, update: { artistRewardKobo: kobo }, create: { id: 1, artistRewardKobo: kobo } });
  await audit(admin, "Changed artist reward", "settings", `${kobo / 100} naira per delivered order`);
  redirect(`${BACK}?saved=1`);
}

export async function markRewardsPaid(fd: FormData) {
  const admin = await requireAdmin(MANAGERS);
  const artistId = str(fd, "artistId");
  if (!artistId) bail(BACK, "Choose an artist.");
  const r = await db.artistReward.updateMany({ where: { artistId, paidAt: null }, data: { paidAt: new Date() } });
  await audit(admin, "Marked artist rewards paid", artistId, `${r.count} rewards`);
  redirect(`${BACK}?paid=${r.count}`);
}
