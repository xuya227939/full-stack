import ShopLayout from "@/components/shop/ShopLayout";
import PasswordReset from "@/components/commerce/PasswordReset";
import Link from "next/link";
export const metadata = {
  title: "Choose a new password | VERDANT",
  robots: { index: false, follow: false },
};
export default async function ResetPassword({
  searchParams,
}: {
  searchParams: Promise<{ token_hash?: string }>;
}) {
  const { token_hash } = await searchParams;
  return (
    <ShopLayout>
      <section className="v-section v-signin">
        <h1>A fresh start.</h1>
        {token_hash ? (
          <PasswordReset token={token_hash} />
        ) : (
          <>
            <p>This reset link is incomplete or expired.</p>
            <Link className="v-button" href="/en/forgot-password">
              Request a new link
            </Link>
          </>
        )}
      </section>
    </ShopLayout>
  );
}
