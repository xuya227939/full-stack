import { categoryIds, type Product } from "@/lib/commerce/schema";
export { money as formatPrice } from "@/lib/commerce/schema";
export type { Product } from "@/lib/commerce/schema";
export const CATEGORIES = categoryIds.map((id, i) => ({
  id,
  name: [
    "2 Passenger",
    "4 Passenger",
    "6 Passenger",
    "8 Passenger",
    "Lifted",
    "Utility",
    "Street Legal",
  ][i],
  description: [
    "A quieter way to play",
    "Bring everyone along",
    "Room for more memories",
    "Move your whole group",
    "Take the scenic route",
    "Built for the everyday",
    "Explore your neighborhood",
  ][i],
}));
export const demoProducts: Product[] = CATEGORIES.map((category, i) => ({
  id: `00000000-0000-4000-8000-${String(i + 1).padStart(12, "0")}`,
  slug: [
    "fairway-2",
    "coast-4",
    "gather-6",
    "estate-8",
    "summit-4",
    "workmate",
    "avenue-4",
  ][i],
  sku: `VD-${["F2", "C4", "G6", "E8", "S4", "U2", "A4"][i]}`,
  model_code: ["F2", "C4", "G6", "E8", "S4", "U2", "A4"][i],
  name: [
    "The Fairway",
    "The Coast",
    "The Gather",
    "The Estate",
    "The Summit",
    "The Workmate",
    "The Avenue",
  ][i],
  category: category.id,
  is_street_legal: i === 6,
  price_cents: [799900, 949900, 1149900, 1399900, 1099900, 899900, 1249900][i],
  compare_at_price_cents: null,
  status: "published",
  is_featured: [1, 4, 6].includes(i),
  is_bestseller: i === 1,
  sort_order: i,
  media: {
    images: [`/carts/${category.id}.svg`, `/carts/${category.id}-detail.svg`],
    thumbnail: `/carts/${category.id}.svg`,
  },
  description:
    "Considered design. Effortless electric power. A more enjoyable way to get wherever the day takes you. This illustrative model shows the catalog experience; final equipment and pricing are confirmed in your written quote.",
  highlights: [
    "Quiet electric drive",
    "Comfortable, considered seating",
    "Lithium battery platform",
    "Personal service from inquiry to delivery",
  ],
  specs: {
    Seating: `${[2, 4, 6, 8, 4, 2, 4][i]} passengers`,
    Powertrain: "Electric · illustrative specification",
    Battery: "Lithium · capacity confirmed in quote",
    Range: "Confirmed for your selected model",
    Dimensions: "Available on request",
    Certification:
      i === 6
        ? "Verify local road eligibility before purchase"
        : "Private property use; verify local requirements",
  },
  accessories: [
    "Included: onboard charger",
    "Included: LED lighting",
    "Optional: weather enclosure",
    "Optional: storage accessories",
  ],
  use_cases:
    i === 5
      ? ["Estate maintenance", "Hospitality", "Campus operations"]
      : ["Golf & leisure", "Resorts & hospitality", "Private communities"],
  faqs: [
    {
      question: "Can I order a fleet?",
      answer:
        "Yes. Request a quote with your quantity and delivery destination for a coordinated fleet proposal.",
    },
    {
      question: "Can I drive this on public roads?",
      answer:
        "Road eligibility depends on the vehicle specification and your local rules. Ask us to confirm the required documentation before ordering.",
    },
  ],
  warranty_summary:
    "Warranty terms, coverage and parts support will be specified in your written sales agreement. Demo content is not a warranty commitment.",
  related_product_ids: [],
}));
