import Link from "next/link";
import { listProducts, isDemoCatalog } from "@/lib/commerce/catalog";
import { CATEGORIES } from "@/constants/products";
import ProductCard from "@/components/shop/ProductCard";
import ShopLayout from "@/components/shop/ShopLayout";
export const metadata = {
  title: "Explore electric golf carts | VERDANT",
  description:
    "Explore 2, 4, 6 and 8 passenger electric golf carts, lifted vehicles, utility carts and street legal options.",
  alternates: { canonical: "/en/golf-carts" },
};
export default async function Catalog({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{
    q?: string;
    category?: string;
    sort?: string;
    min?: string;
    max?: string;
    street_legal?: string;
  }>;
}) {
  const { lang } = await params,
    filters = await searchParams,
    all = await listProducts(),
    q = (filters.q || "").slice(0, 160).toLowerCase();
  const products = all.filter(
    (p) =>
      (!filters.category || p.category === filters.category) &&
      (!q || `${p.name} ${p.sku} ${p.model_code}`.toLowerCase().includes(q)) &&
      (!filters.min || p.price_cents >= Number(filters.min) * 100) &&
      (!filters.max || p.price_cents <= Number(filters.max) * 100) &&
      (!filters.street_legal || p.is_street_legal),
  );
  if (filters.sort === "price-asc")
    products.sort((a, b) => a.price_cents - b.price_cents);
  if (filters.sort === "price-desc")
    products.sort((a, b) => b.price_cents - a.price_cents);
  if (filters.sort === "name")
    products.sort((a, b) => a.name.localeCompare(b.name));
  return (
    <ShopLayout currentLocale={lang}>
      <div className="v-page-header">
        <span className="v-eyebrow">THE COLLECTION</span>
        <h1>
          Your pace.
          <br />
          <em>Your possibility.</em>
        </h1>
        <p>Seven ways to make the everyday feel a little more extraordinary.</p>
      </div>
      <section className="v-section v-catalog">
        <form className="v-filters" action={`/${lang}/golf-carts`}>
          <label>
            Find a model
            <input
              name="q"
              defaultValue={filters.q}
              placeholder="Search name or SKU"
            />
          </label>
          <label>
            Collection
            <select name="category" defaultValue={filters.category || ""}>
              <option value="">All collections</option>
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Sort by
            <select name="sort" defaultValue={filters.sort || "featured"}>
              <option value="featured">Featured</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
              <option value="name">Model name</option>
            </select>
          </label>
          <label>
            Min. USD
            <input
              name="min"
              type="number"
              min="0"
              defaultValue={filters.min}
            />
          </label>
          <label>
            Max. USD
            <input
              name="max"
              type="number"
              min="0"
              defaultValue={filters.max}
            />
          </label>
          <label className="v-checkbox">
            <input
              type="checkbox"
              name="street_legal"
              value="1"
              defaultChecked={!!filters.street_legal}
            />
            Street legal
          </label>
          <button className="v-button">Apply filters</button>
          <Link className="v-text-button" href={`/${lang}/golf-carts`}>
            Reset
          </Link>
        </form>
        <p className="v-muted">
          {products.length} models
          {isDemoCatalog()
            ? " · Preview collection. Sample pricing and specifications."
            : ""}
        </p>
        {products.length ? (
          <div className="v-product-grid">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} currentLocale={lang} />
            ))}
          </div>
        ) : (
          <div className="v-empty">
            <h2>No models found.</h2>
            <p>Try a different collection or clear your filters.</p>
            <Link className="v-button" href={`/${lang}/golf-carts`}>
              View all models
            </Link>
          </div>
        )}
      </section>
    </ShopLayout>
  );
}
