import Link from "next/link";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/commerce/auth";
export const metadata = {
  title: "Operations | VERDANT",
  robots: { index: false, follow: false },
};
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  try {
    await requireAdmin();
  } catch {
    redirect("/en/signin?callbackUrl=%2Fadmin");
  }
  return (
    <div className="verdant v-admin">
      <aside>
        <Link className="v-logo" href="/admin">
          VERDANT <small>OPERATIONS</small>
        </Link>
        <nav aria-label="Operations">
          {["products", "quotes", "orders", "sync"].map((s) => (
            <Link key={s} href={`/admin/${s}`}>
              {s === "sync"
                ? "ERP & delivery jobs"
                : s[0].toUpperCase() + s.slice(1)}
            </Link>
          ))}
        </nav>
        <Link href="/en">View storefront ↗</Link>
      </aside>
      <main>{children}</main>
    </div>
  );
}
