import ShopLayout from "@/components/shop/ShopLayout";
import PasswordReset from "@/components/commerce/PasswordReset";
export const metadata = {
  title: "Reset your password | VERDANT",
  robots: { index: false, follow: false },
};
export default function ForgotPassword() {
  return (
    <ShopLayout>
      <section className="v-section v-signin">
        <span className="v-eyebrow">YOUR ACCOUNT</span>
        <h1>A fresh start.</h1>
        <p>We’ll email you a secure link to reset your password.</p>
        <PasswordReset />
      </section>
    </ShopLayout>
  );
}
