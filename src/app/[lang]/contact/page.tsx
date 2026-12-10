import ShopLayout from "@/components/shop/ShopLayout";
import QuoteForm from "@/components/commerce/QuoteForm";
import { contactEmail, whatsapp } from "@/lib/commerce/config";
export const metadata = {
  title: "Contact & request a quote | VERDANT",
  description:
    "Tell us about your next electric golf cart, fleet needs and delivery destination. Request a tailored quote from VERDANT.",
  alternates: { canonical: "/en/contact" },
};
export default function Contact() {
  return (
    <ShopLayout>
      <section className="v-section v-contact">
        <div>
          <span className="v-eyebrow">LET’S START SOMETHING GOOD</span>
          <h1>
            Your next journey
            <br />
            <em>starts here.</em>
          </h1>
          <p>
            One cart or a whole fleet. Tell us what you have in mind and we’ll
            help you find your way.
          </p>
          {contactEmail && (
            <p>
              <a className="v-inline-link" href={`mailto:${contactEmail}`}>
                {contactEmail} ↗
              </a>
            </p>
          )}
          {whatsapp && (
            <p>
              <a
                className="v-inline-link"
                href={`https://wa.me/${whatsapp}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Chat on WhatsApp ↗
              </a>
            </p>
          )}
          <p className="v-muted">
            A quote helps us confirm model availability, equipment, shipping and
            applicable charges for your destination.
          </p>
        </div>
        <QuoteForm />
      </section>
    </ShopLayout>
  );
}
