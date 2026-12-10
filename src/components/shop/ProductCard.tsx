import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { money, type Product } from "@/lib/commerce/schema";
export default function ProductCard({
  product: p,
  currentLocale = "en",
}: {
  product: Product;
  currentLocale?: string;
}) {
  return (
    <Link
      className="v-product-card"
      href={`/${currentLocale}/product/${p.slug}`}
    >
      <div className="v-product-image">
        <Image
          src={p.media.thumbnail}
          alt={`${p.name} electric golf cart`}
          fill
          sizes="(max-width:700px) 100vw, (max-width:1000px) 50vw, 33vw"
        />
        {p.is_bestseller && (
          <span className="v-pill">A favorite for everyday</span>
        )}
        <span className="v-product-arrow">
          <ArrowUpRight size={20} />
        </span>
      </div>
      <div className="v-product-meta">
        <div>
          <span className="v-eyebrow">{p.category.replaceAll("-", " ")}</span>
          <h3>{p.name}</h3>
        </div>
        <div>
          <span className="v-muted">From</span>
          <p>{money(p.price_cents)}</p>
        </div>
      </div>
    </Link>
  );
}
