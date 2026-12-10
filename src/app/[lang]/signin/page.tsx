import { Suspense } from "react";
import ShopLayout from "@/components/shop/ShopLayout";
import SignInClient from "./SignInClient";
export const metadata = {
  title: "Sign in | VERDANT",
  robots: { index: false, follow: false },
};
export default function SignIn() {
  return (
    <ShopLayout>
      <section className="v-section v-signin">
        <span className="v-eyebrow">YOUR VERDANT ACCOUNT</span>
        <h1>Welcome back.</h1>
        <p>Sign in to view your orders, inquiries and delivery details.</p>
        <Suspense fallback={<p>Loading sign-in…</p>}>
          <SignInClient />
        </Suspense>
      </section>
    </ShopLayout>
  );
}
