import ShopLayout from "@/components/shop/ShopLayout";
import CartPage from "@/components/commerce/CartPage";
export const metadata = {
  title: "Your cart | VERDANT",
  robots: { index: false, follow: false },
};
export default function Cart() {
  return (
    <ShopLayout>
      <section className="v-section v-narrow">
        <span className="v-eyebrow">YOUR SELECTION</span>
        <h1>Your next journey.</h1>
        <CartPage />
      </section>
    </ShopLayout>
  );
}
