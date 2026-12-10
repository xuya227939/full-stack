"use client";
import Link from "next/link";
import { useState, useEffect } from "react";
import { useCartStore, selectSubtotal } from "@/stores/cart";
import { money } from "@/lib/commerce/schema";
import { CartItems } from "@/components/shop/CartDrawer";
export default function CartPage() {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const items = useCartStore((s) => s.items),
    total = useCartStore(selectSubtotal);
  if (!ready) return <p role="status">Loading your cart…</p>;
  return items.length ? (
    <>
      <CartItems />
      <div className="v-total">
        <span>Estimated subtotal</span>
        <b>{money(total)}</b>
      </div>
      <p className="v-muted">
        USD. Final product pricing is verified at checkout. Contact us to agree
        delivery arrangements and any additional charges.
      </p>
      <Link className="v-button" href="/en/checkout">
        Continue to checkout ↗
      </Link>
    </>
  ) : (
    <div className="v-empty">
      <h2>A little room for adventure.</h2>
      <p>Your cart is currently empty.</p>
      <Link className="v-button" href="/en/golf-carts">
        Explore the collection
      </Link>
    </div>
  );
}
