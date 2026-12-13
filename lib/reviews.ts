import { db } from "@/lib/db";
import { reviewerName } from "@/lib/reviews-math";

export async function getReviewSummary(productId: string): Promise<{ count: number; avg: number }> {
  try {
    const r = await db.review.aggregate({ where: { productId, status: "APPROVED" }, _avg: { rating: true }, _count: { _all: true } });
    return { count: r._count._all, avg: Math.round((r._avg.rating ?? 0) * 10) / 10 };
  } catch {
    return { count: 0, avg: 0 };
  }
}

export async function getProductReviews(productId: string, take = 10) {
  try {
    return await db.review.findMany({ where: { productId, status: "APPROVED" }, orderBy: { createdAt: "desc" }, take, select: { id: true, rating: true, comment: true, displayName: true, createdAt: true } });
  } catch {
    return [];
  }
}

export type HomeReview = { id: string; rating: number; comment: string; name: string; productName: string; productSlug: string; createdAt: Date };

/**
 * Real, approved reviews for the home page. Nothing is made up: with no approved reviews this returns an empty list
 * and the home page shows no review section at all.
 * "count" and "avg" cover every approved review; "reviews" are the latest ones that include a written comment.
 */
export async function getHomeReviews(take = 6): Promise<{ count: number; avg: number; reviews: HomeReview[] }> {
  try {
    const [agg, rows] = await Promise.all([
      db.review.aggregate({ where: { status: "APPROVED" }, _avg: { rating: true }, _count: { _all: true } }),
      db.review.findMany({
        where: { status: "APPROVED", comment: { not: null }, product: { active: true } },
        orderBy: { createdAt: "desc" },
        take: take * 3,
        select: { id: true, rating: true, comment: true, displayName: true, createdAt: true, product: { select: { name: true, slug: true } } },
      }),
    ]);
    const reviews = rows
      .filter((r) => (r.comment ?? "").trim().length >= 12)
      .slice(0, take)
      .map((r) => ({ id: r.id, rating: r.rating, comment: (r.comment ?? "").trim(), name: reviewerName(r.displayName), productName: r.product.name, productSlug: r.product.slug, createdAt: r.createdAt }));
    return { count: agg._count._all, avg: Math.round((agg._avg.rating ?? 0) * 10) / 10, reviews };
  } catch {
    return { count: 0, avg: 0, reviews: [] };
  }
}
