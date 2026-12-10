import InfoPage from "@/components/commerce/InfoPage";
export const metadata = {
  title: "Order terms | VERDANT",
  alternates: { canonical: "/en/service" },
};
export default function Terms() {
  return (
    <InfoPage
      eyebrow="BEFORE YOUR JOURNEY"
      title="Clear terms. A better start."
      intro="These are draft ordering notes pending the owner’s approved sales terms. Confirm the applicable written agreement before making a payment."
      sections={[
        {
          title: "Product details & quotes",
          body: "Catalog illustrations, sample specifications and indicative prices are subject to confirmation. Your written proposal should identify the exact model, equipment, quantity, product price, freight, taxes, duties and destination requirements.",
        },
        {
          title: "Payment & fulfillment",
          body: "Vehicle payments use secure Stripe checkout. A payment confirmation records receipt of payment; delivery timing and responsibilities are defined in your written order agreement. Contact the team about cancellations, returns, refunds or delivery changes before taking action.",
        },
        {
          title: "Responsible operation",
          body: "Use the vehicle according to the supplied instructions and confirm applicable local road, registration, insurance and safety requirements. Warranty coverage and exclusions are specified in the approved warranty agreement.",
        },
      ]}
    />
  );
}
