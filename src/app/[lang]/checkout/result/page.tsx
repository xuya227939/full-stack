"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import ShopLayout from "@/components/shop/ShopLayout";
import { useCartStore } from "@/stores/cart";
import { track } from "@/components/commerce/analytics";
function Result() {
  const id = useSearchParams().get("session_id"),
    [status, setStatus] = useState("Confirming your payment…"),
    [paid, setPaid] = useState(false);
  const clear = useCartStore((s) => s.clear);
  useEffect(() => {
    let disposed = false,
      timer: ReturnType<typeof setTimeout>,
      attempts = 0;
    async function poll() {
      if (!id) {
        setStatus("No payment session was provided.");
        return;
      }
      try {
        const response = await fetch(
          `/api/checkout/status?session_id=${encodeURIComponent(id)}`,
          { cache: "no-store" },
        );
        const d = await response.json();
        if (disposed) return;
        if (response.ok && d.payment_status === "paid") {
          setPaid(true);
          setStatus(`Payment received. Your order reference is ${d.order_no}.`);
          if (d.purchase_mode !== "buy_now") clear();
          if (!sessionStorage.getItem(`purchase:${id}`)) {
            track("purchase", {
              transaction_id: d.order_no,
              currency: d.currency,
              value: d.total_cents / 100,
              items: d.order_items.map(
                (i: {
                  sku: string;
                  product_name: string;
                  unit_price_cents: number;
                  quantity: number;
                }) => ({
                  item_id: i.sku,
                  item_name: i.product_name,
                  price: i.unit_price_cents / 100,
                  quantity: i.quantity,
                }),
              ),
            });
            sessionStorage.setItem(`purchase:${id}`, "1");
          }
          return;
        }
        if (response.ok && ["failed", "refunded"].includes(d.payment_status)) {
          setStatus(
            `Payment status: ${d.payment_status}. Contact us for help.`,
          );
          return;
        }
      } catch {}
      if (!disposed && ++attempts < 30) timer = setTimeout(poll, 2000);
      else if (!disposed)
        setStatus(
          "Payment confirmation is still processing. Check your email or account before trying to pay again.",
        );
    }
    poll();
    return () => {
      disposed = true;
      clearTimeout(timer);
    };
  }, [id, clear]);
  return (
    <div className="v-narrow v-section">
      <span className="v-eyebrow">YOUR JOURNEY</span>
      <h1>{paid ? "Thank you." : "We’re checking."}</h1>
      <p role="status">{status}</p>
      <Link className="v-button" href="/en/account">
        View my account
      </Link>
    </div>
  );
}
export default function PaymentResult() {
  return (
    <ShopLayout>
      <Suspense fallback={<p>Loading confirmation…</p>}>
        <Result />
      </Suspense>
    </ShopLayout>
  );
}
