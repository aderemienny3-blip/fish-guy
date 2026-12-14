"use client";

import { useEffect, useState } from "react";
import { Check, X } from "lucide-react";
import { useCart } from "@/components/shop/cart";

const SHOW_MS = 5000;

/**
 * Confirms an add to the cart without taking over the screen.
 * The wrapper is always on the page and announced politely to screen readers; the toast inside it comes and goes.
 * It stays while the mouse or keyboard focus is on it, closes on Escape, and is hidden whenever the cart itself is open.
 */
export function CartToast() {
  const { toast, dismissToast, isOpen, setOpen } = useCart();
  const [held, setHeld] = useState(false);

  useEffect(() => {
    if (isOpen && toast) dismissToast();
  }, [isOpen, toast, dismissToast]);

  useEffect(() => {
    if (!toast) setHeld(false);
  }, [toast]);

  useEffect(() => {
    if (!toast || held) return;
    const t = window.setTimeout(dismissToast, SHOW_MS);
    return () => window.clearTimeout(t);
  }, [toast, held, dismissToast]);

  useEffect(() => {
    if (!toast) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") dismissToast(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [toast, dismissToast]);

  return (
    <div className="cart-toast-region" role="status" aria-live="polite" aria-atomic="true">
      {toast && !isOpen && (
        <div
          className="cart-toast"
          key={toast.id}
          onMouseEnter={() => setHeld(true)}
          onMouseLeave={() => setHeld(false)}
          onFocus={() => setHeld(true)}
          onBlur={() => setHeld(false)}
        >
          <Check className="cart-toast-icon" aria-hidden="true" />
          <p className="cart-toast-text">
            <strong>Added to cart</strong>
            <span>{toast.name} · {toast.added} {toast.unit}{toast.inCart > toast.added ? ` (${toast.inCart} ${toast.unit} in cart)` : ""}</span>
          </p>
          <button type="button" className="cart-toast-view" onClick={() => setOpen(true)}>View cart</button>
          <button type="button" className="cart-toast-close" aria-label="Dismiss" onClick={dismissToast}><X aria-hidden="true" /></button>
        </div>
      )}
    </div>
  );
}
