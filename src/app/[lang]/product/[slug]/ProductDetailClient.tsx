"use client";
import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { ArrowUpRight, Check, ChevronLeft, ChevronRight } from "lucide-react";
import { money, type Product } from "@/lib/commerce/schema";
import { useCartStore } from "@/stores/cart";
import QuoteForm from "@/components/commerce/QuoteForm";
import { TrackView, track } from "@/components/commerce/analytics";
export default function ProductDetailClient({
  product: p,
  currentLocale = "en",
}: {
  product: Product;
  currentLocale?: string;
}) {
  const [active, setActive] = useState(0),
    [quote, setQuote] = useState(false),
    [quantity, setQuantity] = useState(1),
    add = useCartStore((s) => s.addItem),
    close = useCartStore((s) => s.closeCart),
    router = useRouter();
  function addToCart(buy = false) {
    if (buy) {
      close();
      router.push(
        `/${currentLocale}/checkout?model=${encodeURIComponent(p.slug)}&quantity=${quantity}`,
      );
      return;
    }
    add(p, quantity);
    track("add_to_cart", {
      currency: "USD",
      value: (p.price_cents * quantity) / 100,
      items: [
        {
          item_id: p.sku,
          item_name: p.name,
          price: p.price_cents / 100,
          quantity,
        },
      ],
    });
  }
  return (
    <>
      <TrackView sku={p.sku} name={p.name} price={p.price_cents} />
      <section className="v-detail">
        <div className="v-gallery">
          <div className="v-detail-image">
            <Image
              src={p.media.images[active]}
              alt={`${p.name}, view ${active + 1}`}
              fill
              priority
              sizes="(max-width:800px) 100vw, 55vw"
            />
            <div className="v-gallery-controls">
              <button
                aria-label="Previous image"
                onClick={() =>
                  setActive(
                    (active + p.media.images.length - 1) %
                      p.media.images.length,
                  )
                }
              >
                <ChevronLeft />
              </button>
              <span>
                {active + 1} / {p.media.images.length}
              </span>
              <button
                aria-label="Next image"
                onClick={() => setActive((active + 1) % p.media.images.length)}
              >
                <ChevronRight />
              </button>
            </div>
          </div>
          <div className="v-thumbnails">
            {p.media.images.map((src, i) => (
              <button
                key={src}
                aria-label={`View image ${i + 1}`}
                aria-pressed={active === i}
                onClick={() => setActive(i)}
              >
                <Image src={src} alt="" width={100} height={70} />
              </button>
            ))}
          </div>
          {p.media.videoUrl && (
            <video controls preload="none" poster={p.media.thumbnail}>
              <source src={p.media.videoUrl} />
              Your browser does not support video.
            </video>
          )}
        </div>
        <div className="v-detail-copy">
          <span className="v-eyebrow">
            {p.category.replaceAll("-", " ")} / {p.model_code}
          </span>
          <h1>{p.name}</h1>
          <div className="v-detail-price">
            {money(p.price_cents)}{" "}
            <span>
              USD
              {p.compare_at_price_cents && (
                <>
                  {" "}
                  · <s>{money(p.compare_at_price_cents)}</s>
                </>
              )}
            </span>
          </div>
          <p>{p.description}</p>
          <ul className="v-highlights">
            {p.highlights.map((h) => (
              <li key={h}>
                <Check size={16} />
                {h}
              </li>
            ))}
          </ul>
          <label className="v-quantity">
            Quantity
            <input
              type="number"
              min="1"
              max="100"
              value={quantity}
              onChange={(e) =>
                setQuantity(
                  Math.min(100, Math.max(1, Number(e.target.value) || 1)),
                )
              }
            />
          </label>
          <div className="v-product-actions">
            <button className="v-button" onClick={() => addToCart(true)}>
              Buy now <ArrowUpRight size={17} />
            </button>
            <button
              className="v-button v-button-outline"
              onClick={() => addToCart()}
            >
              Add to cart
            </button>
            <button className="v-text-button" onClick={() => setQuote(true)}>
              Request a tailored quote ↗
            </button>
          </div>
          <p className="v-muted">
            SKU {p.sku} · Delivery and final specifications confirmed before
            fulfillment.
          </p>
        </div>
      </section>
      <Dialog open={quote} onOpenChange={setQuote}>
        <DialogContent className="verdant v-quote-dialog">
          <DialogHeader>
            <DialogTitle>Let’s plan your next journey.</DialogTitle>
            <DialogDescription>
              Tell us what you have in mind for {p.name}.
            </DialogDescription>
          </DialogHeader>
          <QuoteForm product={p} />
        </DialogContent>
      </Dialog>
    </>
  );
}
