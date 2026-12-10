"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useCartStore, selectSubtotal } from "@/stores/cart";
import { money, type Product } from "@/lib/commerce/schema";
import { track } from "./analytics";
export const shippingFields = [
  { name: "recipient_name", label: "Recipient name", required: true },
  { name: "phone", label: "Phone", type: "tel", required: true },
  { name: "country", label: "Country (2-letter code)", required: true },
  { name: "state", label: "State / region" },
  { name: "city", label: "City", required: true },
  { name: "postal_code", label: "Postal code", required: true },
  { name: "address_line1", label: "Street address", required: true },
  { name: "address_line2", label: "Apartment / suite (optional)" },
];
export default function CheckoutForm({
  buyNow,
  quantity = 1,
}: {
  buyNow?: Product;
  quantity?: number;
}) {
  const { data: session } = useSession();
  const cartItems = useCartStore((s) => s.items),
    cartTotal = useCartStore(selectSubtotal);
  const items = buyNow
      ? [
          {
            key: buyNow.id,
            sku: buyNow.sku,
            name: buyNow.name,
            price_cents: buyNow.price_cents,
            quantity,
          },
        ]
      : cartItems,
    total = buyNow ? buyNow.price_cents * quantity : cartTotal;
  const [ready, setReady] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  useEffect(() => setReady(true), []);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const f = new FormData(e.currentTarget);
    try {
      track("begin_checkout", {
        currency: "USD",
        value: total / 100,
        items: items.map((i) => ({
          item_id: i.sku,
          item_name: i.name,
          quantity: i.quantity,
          price: i.price_cents / 100,
        })),
      });
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          purchase_mode: buyNow ? "buy_now" : "cart",
          items: items.map((i) => ({ sku: i.sku, quantity: i.quantity })),
          email: f.get("email"),
          shipping_address: Object.fromEntries(
            shippingFields.map((k) => [k.name, f.get(k.name)]),
          ),
          lang: "en",
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      window.location.assign(data.url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to start checkout");
      setBusy(false);
    }
  }
  if (!ready) return <p>Loading checkout…</p>;
  if (!items.length)
    return (
      <div className="v-empty">
        <h2>Your cart is empty.</h2>
        <Link className="v-button" href="/en/golf-carts">
          Explore the collection
        </Link>
      </div>
    );
  return (
    <div className="v-checkout-grid">
      <form className="v-form" onSubmit={submit}>
        <h2>Your details</h2>
        <label>
          Email
          <input
            required
            type="email"
            name="email"
            key={session?.user.email || "guest"}
            defaultValue={session?.user.email || ""}
            readOnly={!!session?.user.email}
          />
        </label>
        <h3>Delivery destination</h3>
        <div className="v-form-grid">
          {shippingFields.map((f) => (
            <label key={f.name}>
              {f.label}
              <input
                name={f.name}
                type={f.type || "text"}
                required={f.required}
                minLength={f.name === "country" ? 2 : undefined}
                maxLength={f.name === "country" ? 2 : 250}
                autoComplete={f.name === "country" ? "country" : undefined}
              />
            </label>
          ))}
        </div>
        <label className="v-checkbox">
          <input required type="checkbox" />I have reviewed the shipping and
          warranty policies and agreed delivery arrangements with the team.
        </label>
        <p className="v-muted">
          This checkout charges the listed product total only. For a delivered
          quote including freight, taxes or import duties, contact us before
          paying.
        </p>
        {error && (
          <p role="alert" className="v-error">
            {error}
          </p>
        )}
        <button className="v-button" disabled={busy}>
          {busy ? "Opening secure checkout…" : "Continue to secure payment ↗"}
        </button>
        <p className="v-muted">
          Cards and supported digital wallets are offered by Stripe where
          available.
        </p>
      </form>
      <aside className="v-order-summary">
        <span className="v-eyebrow">YOUR ORDER</span>
        {items.map((i) => (
          <div key={i.key}>
            <span>
              {i.name} × {i.quantity}
            </span>
            <b>{money(i.price_cents * i.quantity)}</b>
          </div>
        ))}
        <div className="v-total">
          <span>Estimated product total</span>
          <b>{money(total)}</b>
        </div>
        <p>
          USD · Current published prices are confirmed by the server before
          payment.
        </p>
        <Link className="v-inline-link" href="/en/cart">
          Edit your selection
        </Link>
      </aside>
    </div>
  );
}
