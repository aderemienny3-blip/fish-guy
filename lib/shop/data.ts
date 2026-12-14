import { db } from "@/lib/db";
import { slugifyCategory } from "./format";
import { liveCampaigns, type AdView } from "@/lib/ads/data";
import { matchesQuery, normalizeQuery } from "./search";
import { sortProducts, type SortKey } from "./sort";

export type ShopProduct = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  sizeGuide: string | null;
  category: string | null;
  categorySlug: string | null;
  imageUrl: string | null;
  priceKobo: number;
  unit: string;
  stockQty: number;
  mostOrdered: boolean;
  sponsor: AdView | null;
  cartonKg: number | null;
  isAddOn: boolean;
};

type Row = Awaited<ReturnType<typeof db.product.findMany>>[number];

const toView = (p: Row, top: Set<string>, stickers: AdView[] = []): ShopProduct => ({
  id: p.id,
  slug: p.slug,
  name: p.name,
  description: p.description,
  sizeGuide: p.sizeGuide,
  category: p.category,
  categorySlug: p.category ? slugifyCategory(p.category) : null,
  imageUrl: p.imageUrl,
  priceKobo: p.priceKobo,
  unit: p.unit,
  stockQty: p.stockQty,
  isAddOn: p.isAddOn,
  cartonKg: p.cartonKg,
  mostOrdered: top.has(p.id),
  sponsor: top.has(p.id) && stickers.length ? stickers[[...top].indexOf(p.id) % stickers.length] : null,
});

/** Real "Most ordered" badge: top 3 products by quantity in paid orders over the last 30 days. */
async function topProductIds(): Promise<Set<string>> {
  const since = new Date(Date.now() - 30 * 86_400_000);
  const rows = await db.orderItem.groupBy({
    by: ["productId"],
    where: { order: { status: { in: ["PAID", "PREPARING", "OUT_FOR_DELIVERY", "DELIVERED"] }, paidAt: { gte: since } } },
    _sum: { quantity: true },
    orderBy: { _sum: { quantity: "desc" } },
    take: 3,
  });
  return new Set(rows.filter((r) => (r._sum.quantity ?? 0) > 0).map((r) => r.productId));
}

export type ShopCategory = { label: string; slug: string; count: number; imageUrl: string | null };

export async function getShopData(categorySlug?: string, query?: string, options: { sort?: SortKey; inStock?: boolean } = {}) {
  const [rows, top, stickers] = await Promise.all([
    db.product.findMany({ where: { active: true }, orderBy: [{ category: "asc" }, { name: "asc" }] }),
    topProductIds(),
    liveCampaigns("STICKER"),
  ]);
  const all = rows.filter((p) => !p.isAddOn).map((p) => toView(p, top, stickers));
  const addOns = rows.filter((p) => p.isAddOn).map((p) => toView(p, top));
  const categories: ShopCategory[] = [];
  for (const p of all) {
    if (!p.category || !p.categorySlug) continue;
    const found = categories.find((c) => c.slug === p.categorySlug);
    if (found) {
      found.count++;
      if (!found.imageUrl) found.imageUrl = p.imageUrl; // the first real product photo in the category
    } else categories.push({ label: p.category, slug: p.categorySlug, count: 1, imageUrl: p.imageUrl });
  }
  const q = normalizeQuery(query);
  const byCategory = categorySlug ? all.filter((p) => p.categorySlug === categorySlug) : all;
  const matched = q ? byCategory.filter((p) => matchesQuery(p, q)) : byCategory;
  const available = options.inStock ? matched.filter((p) => p.stockQty > 0) : matched;
  const products = sortProducts(available, options.sort ?? "category");
  return { products, categories, hasAny: all.length > 0, addOns, totalBeforeFilters: matched.length };
}

/** Live, in-stock, non-add-on products for these ids, in the same order as the ids. Used by "Customers also buy". */
export async function getProductsByIds(ids: string[]): Promise<ShopProduct[]> {
  if (ids.length === 0) return [];
  const [rows, top] = await Promise.all([
    db.product.findMany({ where: { id: { in: ids }, active: true, isAddOn: false, stockQty: { gt: 0 } } }),
    topProductIds(),
  ]);
  const byId = new Map(rows.map((r) => [r.id, toView(r, top)]));
  return ids.flatMap((id) => { const v = byId.get(id); return v ? [v] : []; });
}

export async function getProductBySlug(slug: string) {
  const [p, top] = await Promise.all([db.product.findFirst({ where: { slug, active: true } }), topProductIds()]);
  return p ? toView(p, top) : null;
}
