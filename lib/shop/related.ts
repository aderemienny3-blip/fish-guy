import { db } from "@/lib/db";
import { getProductsByIds, type ShopProduct } from "@/lib/shop/data";

/**
 * "Customers also buy": products that really appeared in the same paid orders as this one. Nothing is invented.
 * It stays hidden until there is enough history to mean something:
 *   - at least ALSO_BOUGHT_MIN_ORDERS paid orders contain this product, and
 *   - a suggested product shares at least ALSO_BOUGHT_MIN_TOGETHER of those orders.
 * Raise either number to be stricter, lower to show sooner. Only counts are used; no customer details are read.
 */
export const ALSO_BOUGHT_MIN_ORDERS = 8;
export const ALSO_BOUGHT_MIN_TOGETHER = 3;
const LOOKBACK_DAYS = 180;
const PAID = ["PAID", "PREPARING", "OUT_FOR_DELIVERY", "DELIVERED"] as const;
const REMEMBER_MS = 10 * 60 * 1000;

/** The rule, kept separate so it can be tested: given the counts, which product ids qualify (most shared first)? */
export function pickAlsoBought(ordersWithProduct: number, together: { productId: string; orders: number }[]): string[] {
  if (ordersWithProduct < ALSO_BOUGHT_MIN_ORDERS) return [];
  return together
    .filter((t) => t.orders >= ALSO_BOUGHT_MIN_TOGETHER)
    .sort((a, b) => b.orders - a.orders)
    .map((t) => t.productId);
}

// The ranking changes slowly, so each server instance remembers it for a few minutes. Stock and prices are always read live.
const remembered = new Map<string, { at: number; ids: string[] }>();

async function rankedIds(productId: string): Promise<string[]> {
  const hit = remembered.get(productId);
  if (hit && Date.now() - hit.at < REMEMBER_MS) return hit.ids;

  const since = new Date(Date.now() - LOOKBACK_DAYS * 86_400_000);
  const orders = await db.order.findMany({
    where: { status: { in: [...PAID] }, paidAt: { gte: since }, items: { some: { productId } } },
    select: { id: true },
    orderBy: { paidAt: "desc" },
    take: 1000,
  });
  let ids: string[] = [];
  if (orders.length >= ALSO_BOUGHT_MIN_ORDERS) {
    const rows = await db.orderItem.groupBy({
      by: ["productId"],
      where: { orderId: { in: orders.map((o) => o.id) }, productId: { not: productId } },
      _count: { orderId: true },
      orderBy: { _count: { orderId: "desc" } },
      take: 24, // add-ons and sold-out items are filtered out later, so look at more than we show
    });
    ids = pickAlsoBought(orders.length, rows.map((r) => ({ productId: r.productId, orders: r._count.orderId })));
  }
  remembered.set(productId, { at: Date.now(), ids });
  return ids;
}

/** Up to `take` in-stock products, or an empty list (and the section stays hidden) when the history is thin or anything fails. */
export async function getAlsoBought(productId: string, take = 4): Promise<ShopProduct[]> {
  try {
    const ids = await rankedIds(productId);
    if (ids.length === 0) return [];
    return (await getProductsByIds(ids)).slice(0, take);
  } catch {
    return [];
  }
}
