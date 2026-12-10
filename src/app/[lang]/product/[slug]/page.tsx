import { notFound } from "next/navigation";
import Link from "next/link";
import {
  getProduct,
  listProducts,
  isDemoCatalog,
} from "@/lib/commerce/catalog";
import { jsonLd, siteUrl, whatsapp } from "@/lib/commerce/config";
import ShopLayout from "@/components/shop/ShopLayout";
import ProductCard from "@/components/shop/ProductCard";
import ProductDetailClient from "./ProductDetailClient";
export const revalidate = 300;
export function generateStaticParams() {
  return [];
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}) {
  const { slug } = await params,
    p = await getProduct(slug);
  return p
    ? {
        title: `${p.name} electric golf cart | VERDANT`,
        description: p.description,
        alternates: { canonical: `/en/product/${p.slug}` },
        openGraph: {
          title: p.name,
          description: p.description,
          images: p.media.images,
        },
      }
    : { title: "Model not found | VERDANT" };
}
export default async function ProductPage({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}) {
  const { lang, slug } = await params,
    p = await getProduct(slug);
  if (!p) notFound();
  const all = await listProducts(),
    related = all
      .filter((v) => v.id !== p.id)
      .sort(
        (a, b) =>
          Number(p.related_product_ids.includes(b.id)) -
          Number(p.related_product_ids.includes(a.id)),
      )
      .slice(0, 3);
  return (
    <ShopLayout currentLocale={lang}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd({
            "@context": "https://schema.org",
            "@type": "Product",
            name: p.name,
            description: p.description,
            sku: p.sku,
            image: p.media.images,
            brand: { "@type": "Brand", name: "VERDANT" },
            offers: {
              "@type": "Offer",
              price: p.price_cents / 100,
              priceCurrency: "USD",
              url: `${siteUrl}/en/product/${p.slug}`,
              availability: "https://schema.org/InStock",
            },
          }),
        }}
      />
      {!!p.faqs.length && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: jsonLd({
              "@context": "https://schema.org",
              "@type": "FAQPage",
              mainEntity: p.faqs.map((f) => ({
                "@type": "Question",
                name: f.question,
                acceptedAnswer: { "@type": "Answer", text: f.answer },
              })),
            }),
          }}
        />
      )}
      <div className="v-breadcrumb">
        <Link href={`/${lang}/golf-carts`}>Collection</Link>
        <span>/ {p.name}</span>
      </div>
      {isDemoCatalog() && (
        <p className="v-demo-note v-container">
          Illustrative model · Sample price and specifications. Request a quote
          for confirmed details.
        </p>
      )}
      <ProductDetailClient product={p} currentLocale={lang} />
      <section className="v-section v-details-grid">
        <div>
          <span className="v-eyebrow">THE DETAILS THAT MATTER</span>
          <h2>
            Thoughtfully <em>equipped.</em>
          </h2>
          <dl className="v-specs">
            {Object.entries(p.specs).map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div>
          <h3>Equipment & accessories</h3>
          <ul>
            {p.accessories.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
          <h3>Made for</h3>
          <p>{p.use_cases.join(" · ")}</p>
          <h3>Warranty & care</h3>
          <p>{p.warranty_summary}</p>
          <Link className="v-inline-link" href={`/${lang}/warranty`}>
            Explore ownership support ↗
          </Link>
          {whatsapp && (
            <p>
              <a
                className="v-inline-link"
                href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(`Hello, I am interested in ${p.name} (${p.model_code}, ${p.sku}).`)}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Ask about this model on WhatsApp ↗
              </a>
            </p>
          )}
        </div>
      </section>
      <section className="v-section v-faq-section">
        <h2>
          A few things to <em>know.</em>
        </h2>
        {p.faqs.map((f) => (
          <details key={f.question}>
            <summary>{f.question}</summary>
            <p>{f.answer}</p>
          </details>
        ))}
      </section>
      <section className="v-section">
        <div className="v-section-heading">
          <h2>
            More ways to <em>wander.</em>
          </h2>
        </div>
        <div className="v-product-grid">
          {related.map((p) => (
            <ProductCard key={p.id} product={p} currentLocale={lang} />
          ))}
        </div>
      </section>
    </ShopLayout>
  );
}
