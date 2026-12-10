import InfoPage from "@/components/commerce/InfoPage";
export const metadata = {
  title: "Shipping & delivery | VERDANT",
  alternates: { canonical: "/en/shipping-policy" },
};
export default function Shipping() {
  return (
    <InfoPage
      eyebrow="OWNERSHIP / DELIVERY"
      title="A clear path to your door."
      intro="Delivery arrangements are tailored to your model, order quantity and destination. This draft policy must be finalized by the business before launch."
      sections={[
        {
          title: "Before you pay",
          body: "Request a delivered quote to confirm vehicle availability, production or dispatch estimates, freight charges, taxes, duties and unloading requirements. Product checkout totals cover the listed vehicles only. Do not assume freight or import charges are included.",
        },
        {
          title: "Delivery timing",
          body: "Your written order agreement will specify the expected dispatch and delivery window. Transport schedules, customs clearance and destination requirements can affect timing. We do not publish an unverified delivery guarantee.",
        },
        {
          title: "Tracking & receiving",
          body: "When your order ships, available carrier and tracking information will appear in your account and shipping notification. Inspect the vehicle and packaging on arrival and promptly report any visible damage with photos.",
        },
      ]}
    />
  );
}
