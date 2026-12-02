import { db } from "@/lib/db";

/** How many times each track was bought in the last 90 days. Empty if nothing was bought or the query fails. */
export async function getSalesCounts(): Promise<Map<string, number>> {
  try {
    const since = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
    const rows = await db.musicOrderItem.groupBy({ by: ["trackId"], where: { order: { status: "PAID", paidAt: { gte: since } } }, _count: { _all: true } });
    return new Map(rows.map((r) => [r.trackId, r._count._all]));
  } catch (e) {
    console.error("sales counts failed", e);
    return new Map();
  }
}
