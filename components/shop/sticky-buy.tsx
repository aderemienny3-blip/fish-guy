"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { useCart } from "@/components/shop/cart";
import { naira } from "@/lib/shop/format";

type P = { id: string; slug: string; name: string; priceKobo: number; unit: string; imageUrl: string | null; stockQty: number };

const MAX_PER_ORDER = 200;

/**
 * Phones only (hidden by CSS on wider screens). While the main "Add to cart" button is out of sight on a product page,
 * a bar above the player keeps the price and a one-tap add within reach. It adds one unit; the quantity stepper above is for more.
 */
export function StickyBuy({ product }: { product: P }) {
  const { add, lines } = useCart();
  const [visible, setVisible] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const maxQty = Math.min(product.stockQty, MAX_PER_ORDER);
  const inCart = lines.find((l) => l.productId === product.id)?.qty ?? 0;

  useEffect(() => {
    const main = document.querySelector("[data-main-add]");
    if (!main || typeof IntersectionObserver === "undefined") return;
    // The bottom 200px of the screen is covered by the bottom bar, the player and this bar, so it does not count as "in view".
    const io = new IntersectionObserver(([entry]) => setVisible(!entry.isIntersecting), { rootMargin: "0px 0px -200px 0px" });
    io.observe(main);
    return () => io.disconnect();
  }, [product.id]);

  useEffect(() => {
    if (!justAdded) return;
    const t = window.setTimeout(() => setJustAdded(false), 1800);
    return () => window.clearTimeout(t);
  }, [justAdded]);

  if (product.stockQty <= 0 || !visible) return null;
  const full = inCart >= maxQty;
  return (
    <div className="sticky-buy" role="region" aria-label={`Buy ${product.name}`}>
      <p className="sticky-buy-info">
        <strong>{product.name}</strong>
        <span>{naira(product.priceKobo)} / {product.unit}</span>
      </p>
      <button
        type="button"
        className="button button-gold"
        disabled={full && !justAdded}
        onClick={() => {
          add({ productId: product.id, slug: product.slug, name: product.name, priceKobo: product.priceKobo, unit: product.unit, imageUrl: product.imageUrl, maxQty }, 1);
          setJustAdded(true);
        }}
      >
        {justAdded ? <><Check aria-hidden="true" /> Added</> : full ? "Max in cart" : `Add 1 ${product.unit}`}
      </button>
    </div>
  );
}
