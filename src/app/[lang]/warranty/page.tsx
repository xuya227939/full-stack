import InfoPage from "@/components/commerce/InfoPage";
export const metadata = {
  title: "Warranty & ownership support | VERDANT",
  alternates: { canonical: "/en/warranty" },
};
export default function Warranty() {
  return (
    <InfoPage
      eyebrow="HERE FOR THE JOURNEY"
      title="Confidence, considered."
      intro="Know what’s covered before your first drive. This draft policy is awaiting the owner’s approved warranty terms."
      sections={[
        {
          title: "Your written warranty",
          body: "Coverage periods, covered components, battery terms, exclusions and claim procedures are set out in your written sales agreement. Illustrative catalog content does not create a warranty commitment.",
        },
        {
          title: "Getting support",
          body: "Contact the team with your order number, model, serial number, a description of the issue and supporting photos or video. We’ll help identify the appropriate next steps and available parts support.",
        },
        {
          title: "Care & responsible use",
          body: "Follow the supplied operating, charging and maintenance instructions. Confirm local road eligibility, registration and insurance requirements before operating any vehicle on public roads.",
        },
      ]}
    />
  );
}
