import Link from "next/link";
import ShopLayout from "@/components/shop/ShopLayout";
export default function InfoPage({
  eyebrow,
  title,
  intro,
  sections,
}: {
  eyebrow: string;
  title: string;
  intro: string;
  sections: { title: string; body: string }[];
}) {
  return (
    <ShopLayout>
      <article className="v-section v-narrow v-info">
        <span className="v-eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        <p className="v-intro">{intro}</p>
        {sections.map((s) => (
          <section key={s.title}>
            <h2>{s.title}</h2>
            <p>{s.body}</p>
          </section>
        ))}
        <Link className="v-button" href="/en/contact">
          Talk to our team ↗
        </Link>
      </article>
    </ShopLayout>
  );
}
