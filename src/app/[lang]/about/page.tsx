import InfoPage from "@/components/commerce/InfoPage";
export const metadata = {
  title: "Our story | VERDANT",
  description:
    "Considered electric vehicles for a more enjoyable everyday journey.",
  alternates: { canonical: "/en/about" },
};
export default function About() {
  return (
    <InfoPage
      eyebrow="THE VERDANT WAY"
      title="A quieter kind of progress."
      intro="We’re building an electric collection around a simple idea: getting there should be part of the pleasure."
      sections={[
        {
          title: "Designed around your day",
          body: "From a morning on the fairway to an evening around the neighborhood, our collection brings comfort, practicality and considered design into everyday electric travel.",
        },
        {
          title: "A conversation, first",
          body: "The right vehicle begins with understanding where you’ll use it, who’s coming along and what matters most. Our inquiry process helps turn those details into a clear proposal.",
        },
        {
          title: "A brand in the making",
          body: "This is a demonstration storefront. Company history, manufacturing credentials, certifications and customer stories will be published here after the owner provides verified materials.",
        },
      ]}
    />
  );
}
