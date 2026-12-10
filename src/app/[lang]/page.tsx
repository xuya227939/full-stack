import Link from "next/link";
import Image from "next/image";
import {
  ArrowUpRight,
  ArrowRight,
  Leaf,
  VolumeX,
  Compass,
  Headphones,
} from "lucide-react";
import { listProducts, isDemoCatalog } from "@/lib/commerce/catalog";
import { CATEGORIES } from "@/constants/products";
import ShopLayout from "@/components/shop/ShopLayout";
import ProductCard from "@/components/shop/ProductCard";
import { jsonLd, siteUrl } from "@/lib/commerce/config";
export const revalidate = 300;
export function generateStaticParams() {
  return [{ lang: "en" }];
}
export const metadata = {
  title: "VERDANT | Electric journeys, thoughtfully made",
  description:
    "Discover premium electric golf carts for the fairway, your neighborhood and everywhere in between. Explore the collection or request a fleet quote.",
  alternates: { canonical: "/en" },
};
export default async function Home({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params,
    products = await listProducts(),
    featured = products.filter((p) => p.is_featured).slice(0, 3);
  return (
    <ShopLayout currentLocale={lang}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd({
            "@context": "https://schema.org",
            "@type": "Organization",
            name: "VERDANT",
            url: siteUrl,
          }),
        }}
      />
      <section className="v-hero">
        <div className="v-hero-copy">
          <span className="v-eyebrow">
            <span className="v-live-dot" /> A new perspective on electric
          </span>
          <h1>
            Take the
            <br />
            long way <em>home.</em>
          </h1>
          <p>
            For the fairway. For your favorite people.
            <br />
            For all the little journeys that make life bigger.
          </p>
          <Link className="v-button" href={`/${lang}/golf-carts`}>
            Discover your ride <ArrowUpRight size={18} />
          </Link>
          <div className="v-hero-note">
            <span>01 — THE COAST COLLECTION</span>
            <span>Designed for the everyday escape</span>
          </div>
        </div>
        <div className="v-hero-visual">
          <div className="v-hero-horizon" />
          <span className="v-hero-watermark">GO FURTHER.</span>
          <Image
            src="/carts/hero.svg"
            alt="Concept illustration of the Verdant Coast electric golf cart"
            fill
            priority
            sizes="(max-width:800px) 100vw, 60vw"
            className="v-hero-cart"
          />
          <div className="v-hero-caption">
            <span>
              Quietly electric.
              <br />
              Naturally you.
            </span>
            <Link
              href={`/${lang}/product/coast-4`}
              aria-label="Explore the Coast"
            >
              <ArrowUpRight size={24} />
            </Link>
          </div>
        </div>
      </section>
      <div className="v-value-strip">
        <span>
          <Leaf size={17} />
          All electric. All possibility.
        </span>
        <span>
          <VolumeX size={17} />
          Less noise, more nature.
        </span>
        <span>
          <Compass size={17} />
          Made for your kind of day.
        </span>
      </div>
      <section className="v-section">
        <div className="v-section-heading">
          <div>
            <span className="v-eyebrow">FIND YOUR EVERYDAY ESCAPE</span>
            <h2>
              A ride for every
              <br />
              <em>way of life.</em>
            </h2>
          </div>
          <p>
            From early tee times to golden-hour drives.
            <br />
            Find the electric cart that feels like you.
          </p>
        </div>
        <div className="v-categories">
          {CATEGORIES.map((c, i) => (
            <Link key={c.id} href={`/${lang}/golf-carts?category=${c.id}`}>
              <span className="v-category-number">0{i + 1}</span>
              <span>{c.name}</span>
              <ArrowUpRight size={17} />
            </Link>
          ))}
        </div>
      </section>
      <section className="v-section v-collection">
        <div className="v-section-heading">
          <div>
            <span className="v-eyebrow">THE VERDANT COLLECTION</span>
            <h2>
              Meet your next <em>adventure.</em>
            </h2>
          </div>
          <Link className="v-inline-link" href={`/${lang}/golf-carts`}>
            Explore all models <ArrowRight size={17} />
          </Link>
        </div>
        {isDemoCatalog() && (
          <p className="v-demo-note">
            Preview collection · Concept illustrations, sample prices and
            specifications. Final details are confirmed in your quote.
          </p>
        )}
        <div className="v-product-grid">
          {(featured.length ? featured : products.slice(0, 3)).map((p) => (
            <ProductCard key={p.id} product={p} currentLocale={lang} />
          ))}
        </div>
      </section>
      <section className="v-story">
        <div className="v-story-art">
          <Image
            src="https://images.unsplash.com/photo-1535131749006-b7f58c99034b?auto=format&fit=crop&w=1400&q=85"
            alt="A golfer teeing off on an open green fairway"
            fill
            sizes="(max-width:800px) 100vw, 50vw"
          />
          <span>A little closer to nature.</span>
        </div>
        <div className="v-story-copy">
          <span className="v-eyebrow">PURPOSE IN EVERY DETAIL</span>
          <h2>
            Life moves fast.
            <br />
            <em>You don’t have to.</em>
          </h2>
          <p>
            We believe the best journeys give you room to notice more. The
            morning air. A familiar face. The view you almost missed.
          </p>
          <p>
            Our electric collection brings considered design and everyday
            practicality together, so you can enjoy more of the moments in
            between.
          </p>
          <Link className="v-inline-link" href={`/${lang}/about`}>
            Get to know VERDANT <ArrowUpRight size={17} />
          </Link>
        </div>
      </section>
      <section className="v-section">
        <div className="v-section-heading">
          <div>
            <span className="v-eyebrow">BEYOND THE FAIRWAY</span>
            <h2>
              Where will the day <em>take you?</em>
            </h2>
          </div>
        </div>
        <div className="v-use-cases">
          {[
            {
              title: "The golf life",
              body: "An easy rhythm, from the first tee to the last green.",
              category: "2-passenger",
              number: "01",
            },
            {
              title: "Your neighborhood",
              body: "More time outside. More moments together.",
              category: "4-passenger",
              number: "02",
            },
            {
              title: "Resorts & estates",
              body: "Thoughtful transport for guests, teams and everyday operations.",
              category: "utility",
              number: "03",
            },
          ].map((c) => (
            <Link
              key={c.title}
              href={`/${lang}/golf-carts?category=${c.category}`}
            >
              <span>{c.number} / EXPLORE</span>
              <h3>{c.title}</h3>
              <p>{c.body}</p>
              <ArrowUpRight size={24} />
            </Link>
          ))}
        </div>
      </section>
      <section className="v-ownership">
        <Headphones size={32} />
        <div>
          <span className="v-eyebrow">HERE FOR THE WHOLE JOURNEY</span>
          <h2>
            Personal service.
            <br />
            <em>From day one.</em>
          </h2>
          <p>
            Model guidance, fleet planning, delivery coordination and parts
            support. Let’s start with what you need.
          </p>
        </div>
        <Link className="v-button v-button-light" href={`/${lang}/contact`}>
          Let’s talk about your ride <ArrowUpRight size={18} />
        </Link>
      </section>
    </ShopLayout>
  );
}
