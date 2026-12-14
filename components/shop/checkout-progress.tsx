"use client";

import { Check } from "lucide-react";
import { useCart } from "@/components/shop/cart";

export type CheckoutStep = "cart" | "delivery" | "payment" | "confirmation";

const STEPS: { key: CheckoutStep; label: string }[] = [
  { key: "cart", label: "Cart" },
  { key: "delivery", label: "Delivery" },
  { key: "payment", label: "Payment" },
  { key: "confirmation", label: "Confirmation" },
];

/**
 * Shows where the customer is. It only reflects real state: the checkout page is the Delivery step,
 * Paystack is the Payment step, and an order that is paid is Confirmation. It changes nothing about how checkout works.
 * `complete` marks every step done (a paid order). `requireCart` hides it when the cart is empty (the checkout page).
 */
export function CheckoutProgress({ current, complete = false, requireCart = false }: { current: CheckoutStep; complete?: boolean; requireCart?: boolean }) {
  const { ready, count } = useCart();
  if (requireCart && ready && count < 1) return null;
  const at = STEPS.findIndex((s) => s.key === current);
  return (
    <ol className="checkout-progress" aria-label="Checkout progress">
      {STEPS.map((s, i) => {
        const done = complete || i < at;
        const here = i === at;
        return (
          <li key={s.key} className={done ? "is-done" : here ? "is-current" : ""} aria-current={here ? "step" : undefined}>
            <span className="cp-dot" aria-hidden="true">{done ? <Check /> : i + 1}</span>
            <span className="cp-label">{s.label}{done && <span className="cp-sr"> (done)</span>}</span>
          </li>
        );
      })}
    </ol>
  );
}
