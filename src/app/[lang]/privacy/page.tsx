import InfoPage from "@/components/commerce/InfoPage";
export const metadata = {
  title: "Privacy | VERDANT",
  alternates: { canonical: "/en/privacy" },
};
export default function Privacy() {
  return (
    <InfoPage
      eyebrow="YOUR INFORMATION"
      title="A thoughtful approach to privacy."
      intro="This draft notice describes the storefront’s data flows. The business owner must complete the controller identity, contact details, legal basis, retention periods and applicable rights before launch."
      sections={[
        {
          title: "Information you provide",
          body: "Inquiries collect your contact details, model interest, quantity and shipping needs. Orders store contact and delivery information, purchased models, payment status and fulfillment details. Account information connects your signed-in orders, inquiries and saved addresses.",
        },
        {
          title: "Service providers",
          body: "Supabase stores application and account information. Stripe processes payment information; this storefront does not store card numbers. Resend delivers service emails. Confirmed orders may be shared with the business ERP and delivery partners to arrange fulfillment.",
        },
        {
          title: "Essential storage & optional analytics",
          body: "The cart uses local browser storage and authentication uses session cookies. Optional Google Analytics measurements require your consent. Contact the business using the inquiry page for information or privacy requests while final company contacts are being configured.",
        },
      ]}
    />
  );
}
