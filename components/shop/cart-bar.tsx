"use client";

import { usePathname } from "next/navigation";
import { ShoppingBag } from "lucide-react";
import { useCart } from "@/components/shop/cart";
import { naira } from "@/lib/shop/format";

/**
 * Phones only (hidden by CSS on wider screens, where the header cart is always in view).
 * On the shop and category lists, once something is in the cart, a bar above the player shows the real count and subtotal.
 * Product pages have their own bar (sticky-buy.tsx), so this one stays away from them.
 */
export function CartBar() {
  const pathname = usePathname();
  const { ready, count, subtotalKobo, setOpen, isOpen } = useCart();
  const onList = pathname === "/shop" || pathname.startsWith("/category/");
  if (!onList || !ready || count < 1) return null;
  return (
    <div className="cart-bar" role="region" aria-label="Your cart">
      <ShoppingBag className="cart-bar-icon" aria-hidden="true" />
      <p className="cart-bar-info">
        <strong>{count} {count === 1 ? "item" : "items"}</strong>
        <span>{naira(subtotalKobo)}</span>
      </p>
      <button type="button" className="button button-gold" aria-haspopup="dialog" aria-expanded={isOpen} onClick={() => setOpen(true)}>View cart</button>
    </div>
  );
}
