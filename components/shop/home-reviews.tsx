import Link from "next/link";
import type { HomeReview } from "@/lib/reviews";

const stars = (n: number) => "★".repeat(n) + "☆".repeat(5 - n);
const month = (d: Date) => new Intl.DateTimeFormat("en-NG", { timeZone: "Africa/Lagos", month: "short", year: "numeric" }).format(d);

/** Real reviews only. With none approved yet, the section does not appear at all. */
export function HomeReviews({ count, avg, reviews }: { count: number; avg: number; reviews: HomeReview[] }) {
  if (reviews.length === 0) return null;
  return (
    <section className="shop-section reviews-home" aria-labelledby="home-reviews-title">
      <div className="shop-section-heading">
        <div>
          <p className="eyebrow">FROM CUSTOMERS WHOSE ORDERS ARRIVED</p>
          <h2 id="home-reviews-title">What customers say</h2>
        </div>
        {/* An average from a handful of reviews says little, so it appears once there are five. */}
        {count >= 5 && <p className="reviews-home-score"><strong>{avg.toFixed(1)}</strong> out of 5 from {count} reviews</p>}
      </div>
      <ul className="reviews-home-list">
        {reviews.map((r) => (
          <li key={r.id}>
            <figure>
              <p className="reviews-home-stars" role="img" aria-label={`${r.rating} out of 5`}>{stars(r.rating)}</p>
              <blockquote><p>{r.comment}</p></blockquote>
              <figcaption>
                <span><strong>{r.name}</strong> · Verified buyer</span>
                <span>on <Link href={`/shop/${r.productSlug}`}>{r.productName}</Link> · {month(r.createdAt)}</span>
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </section>
  );
}
