"use client";
import Link from "next/link";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { useCartStore, selectSubtotal } from "@/stores/cart";
import { money } from "@/lib/commerce/schema";
export function CartItems() {
  const { items, updateQuantity, removeItem } = useCartStore();
  return (
    <div className="v-cart-items">
      {items.map((i) => (
        <article key={i.key}>
          <img src={i.image} alt={i.name} />
          <div>
            <Link href={`/en/product/${i.slug}`}>{i.name}</Link>
            <p>{i.sku}</p>
            <label>
              Quantity{" "}
              <input
                aria-label={`Quantity for ${i.name}`}
                type="number"
                min="1"
                max="100"
                value={i.quantity}
                onChange={(e) => updateQuantity(i.key, Number(e.target.value))}
              />
            </label>
            <button className="v-text-button" onClick={() => removeItem(i.key)}>
              Remove
            </button>
          </div>
          <strong>{money(i.price_cents * i.quantity)}</strong>
        </article>
      ))}
    </div>
  );
}
export default function CartDrawer({
  currentLocale = "en",
}: {
  currentLocale?: string;
}) {
  const { isOpen, closeCart, items } = useCartStore(),
    total = useCartStore(selectSubtotal);
  return (
    <Sheet open={isOpen} onOpenChange={(v) => !v && closeCart()}>
      <SheetContent className="verdant v-drawer overflow-y-auto" side="right">
        <SheetHeader>
          <SheetTitle>Your next journey</SheetTitle>
          <SheetDescription>
            Your selected models. Final prices are verified at checkout.
          </SheetDescription>
        </SheetHeader>
        {items.length ? (
          <>
            <CartItems />
            <div className="v-total">
              <span>Estimated subtotal</span>
              <b>{money(total)}</b>
            </div>
            <p className="v-muted">
              Delivery destination and any applicable charges must be agreed
              before payment.
            </p>
            <Link
              className="v-button"
              href={`/${currentLocale}/checkout`}
              onClick={closeCart}
            >
              Continue to checkout ↗
            </Link>
            <Link
              className="v-text-button"
              href={`/${currentLocale}/cart`}
              onClick={closeCart}
            >
              View cart
            </Link>
          </>
        ) : (
          <div className="v-empty">
            <h3>Your cart is waiting for an adventure.</h3>
            <Link
              onClick={closeCart}
              className="v-button"
              href={`/${currentLocale}/golf-carts`}
            >
              Find your ride
            </Link>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
