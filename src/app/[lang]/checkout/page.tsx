import ShopLayout from "@/components/shop/ShopLayout";
import CheckoutForm from "@/components/commerce/CheckoutForm";
import { getProduct } from "@/lib/commerce/catalog";
import { notFound } from "next/navigation";
export const metadata = {
  title: "Secure checkout | VERDANT",
  robots: { index: false, follow: false },
};
export default async function Checkout({
  searchParams,
}: {
  searchParams: Promise<{ model?: string; quantity?: string }>;
}) {
  const q = await searchParams,
    product = q.model ? await getProduct(q.model) : undefined;
  if (q.model && !product) notFound();
  const quantity = Math.min(
    100,
    Math.max(1, Math.floor(Number(q.quantity) || 1)),
  );
  return (
    <ShopLayout>
      <section className="v-section">
        <span className="v-eyebrow">ONE STEP CLOSER</span>
        <h1>Make it yours.</h1>
        <CheckoutForm buyNow={product} quantity={quantity} />
      </section>
    </ShopLayout>
  );
}
