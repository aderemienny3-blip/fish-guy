import { db } from "@/lib/db";
import { getSettings } from "@/lib/admin/settings";

/** An artist cannot earn from their own order. Pure, so it can be tested. */
export const isSelfOrder = (orderEmail: string, artistEmail: string | null) =>
  !!artistEmail && orderEmail.trim().toLowerCase() === artistEmail.trim().toLowerCase();

/**
 * When a food order that came through an artist's link is delivered, credit that artist once.
 * Does nothing if the reward is off (0), the order has no artist link, or it was already credited.
 * Never throws: a reward problem must not block a delivery.
 */
export async function grantArtistReward(orderId: string): Promise<void> {
  try {
    const settings = await getSettings();
    if (settings.artistRewardKobo <= 0) return;
    const order = await db.order.findUnique({ where: { id: orderId }, select: { id: true, status: true, refCode: true, contactEmail: true } });
    if (!order || order.status !== "DELIVERED" || !order.refCode) return;
    const link = await db.trackedLink.findFirst({ where: { code: order.refCode, kind: "ARTIST", artistId: { not: null } }, select: { artistId: true } });
    if (!link?.artistId) return;
    const artist = await db.artist.findUnique({ where: { id: link.artistId }, select: { id: true, email: true } });
    if (!artist || isSelfOrder(order.contactEmail, artist.email)) return;
    // orderId is unique, so a repeat call (or two at once) cannot credit the same order twice.
    await db.artistReward.createMany({ data: { artistId: artist.id, orderId: order.id, amountKobo: settings.artistRewardKobo }, skipDuplicates: true });
  } catch (e) {
    console.error("artist reward failed", e);
  }
}

export type RewardTotals = { count: number; owedKobo: number; paidKobo: number };

export async function rewardTotals(artistId: string): Promise<RewardTotals> {
  const [owed, paid] = await Promise.all([
    db.artistReward.aggregate({ where: { artistId, paidAt: null }, _count: { _all: true }, _sum: { amountKobo: true } }),
    db.artistReward.aggregate({ where: { artistId, paidAt: { not: null } }, _count: { _all: true }, _sum: { amountKobo: true } }),
  ]);
  return { count: owed._count._all + paid._count._all, owedKobo: owed._sum.amountKobo ?? 0, paidKobo: paid._sum.amountKobo ?? 0 };
}
