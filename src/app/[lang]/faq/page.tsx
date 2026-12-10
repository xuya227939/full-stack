import ShopLayout from "@/components/shop/ShopLayout";
import Link from "next/link";
import { jsonLd } from "@/lib/commerce/config";
const faqs = [
  {
    q: "How do I choose my golf cart?",
    a: "Start with passenger count and where you’ll drive. Compare our collections, then request a quote for a model and equipment recommendation.",
  },
  {
    q: "Can I order multiple vehicles?",
    a: "Yes. Include your quantity, intended use and shipping destination in your inquiry so the team can prepare a fleet proposal.",
  },
  {
    q: "How does payment work?",
    a: "You can proceed from your cart to Stripe checkout, or use a secure checkout link supplied after an agreed quote. Available cards and wallets depend on your location and provider eligibility.",
  },
  {
    q: "Is shipping included?",
    a: "Published product prices cover the vehicles only. Shipping, taxes, duties and delivery arrangements must be confirmed in your written quote before payment.",
  },
  {
    q: "Are street legal models legal everywhere?",
    a: "No. Eligibility depends on model specification, local rules and documentation. Confirm all requirements with the team and your local authority before ordering.",
  },
  {
    q: "Where can I see my order progress?",
    a: "Sign in to your account to view linked orders, payment status, fulfillment progress and available tracking information. Guest orders receive email notifications.",
  },
  {
    q: "What warranty is included?",
    a: "Your written sales agreement will specify the applicable warranty, battery coverage, exclusions and support process.",
  },
];
export const metadata = {
  title: "Frequently asked questions | VERDANT",
  alternates: { canonical: "/en/faq" },
};
export default function FAQ() {
  return (
    <ShopLayout>
      <section className="v-section v-narrow v-faq-section">
        <span className="v-eyebrow">A LITTLE CLARITY</span>
        <h1>
          Good questions.
          <br />
          <em>Thoughtful answers.</em>
        </h1>
        {faqs.map((f) => (
          <details key={f.q}>
            <summary>{f.q}</summary>
            <p>{f.a}</p>
          </details>
        ))}
        <p>
          Still curious?{" "}
          <Link className="v-inline-link" href="/en/contact">
            Let’s talk ↗
          </Link>
        </p>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: jsonLd({
              "@context": "https://schema.org",
              "@type": "FAQPage",
              mainEntity: faqs.map((f) => ({
                "@type": "Question",
                name: f.q,
                acceptedAnswer: { "@type": "Answer", text: f.a },
              })),
            }),
          }}
        />
      </section>
    </ShopLayout>
  );
}
