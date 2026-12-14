"use client";

import { useEffect, useState } from "react";
import { Check, Minus, Plus } from "lucide-react";
import { useCart } from "@/components/shop/cart";

type P = { id: string; slug: string; name: string; priceKobo: number; unit: string; imageUrl: string | null; stockQty: number };

const MAX_PER_ORDER = 200;

export function AddToCart({ product, withQuantity = false }: { product: P; withQuantity?: boolean }) {
  const { add, lines } = useCart();
  const [qty, setQty] = useState(1);
  const [justAdded, setJustAdded] = useState(false);
  const maxQty = Math.min(product.stockQty, MAX_PER_ORDER);
  const inCart = lines.find((l) => l.productId === product.id)?.qty ?? 0;

  useEffect(() => {
    if (!justAdded) return;
    const t = window.setTimeout(() => setJustAdded(false), 1800);
    return () => window.clearTimeout(t);
  }, [justAdded]);

  if (product.stockQty <= 0) return <button className="button button-outline" type="button" disabled>Sold out</button>;

  const addNow = () => {
    add(
      { productId: product.id, slug: product.slug, name: product.name, priceKobo: product.priceKobo, unit: product.unit, imageUrl: product.imageUrl, maxQty },
      withQuantity ? qty : 1,
    );
    setJustAdded(true); // the button confirms it; the toast (cart-toast.tsx) says what was added and offers the cart
  };

  return (
    <div className="add-to-cart" data-main-add={withQuantity ? "" : undefined}>
      {withQuantity && (
        <div className="qty-stepper" aria-label="Quantity">
          <button type="button" aria-label="Decrease" disabled={qty <= 1} onClick={() => setQty((q) => Math.max(1, q - 1))}><Minus aria-hidden="true" /></button>
          <output>{qty} {product.unit}</output>
          <button type="button" aria-label="Increase" disabled={qty >= maxQty} onClick={() => setQty((q) => Math.min(maxQty, q + 1))}><Plus aria-hidden="true" /></button>
        </div>
      )}
      <button className="button button-gold" type="button" disabled={inCart >= maxQty && !justAdded} onClick={addNow}>
        {justAdded ? <><Check aria-hidden="true" /> Added</> : inCart >= maxQty ? "Max in cart" : "Add to cart"}
      </button>
    </div>
  );
}
