import Link from "next/link";
export default function ShopFooter({
  currentLocale = "en",
}: {
  currentLocale?: string;
}) {
  const b = `/${currentLocale}`;
  return (
    <footer className="v-footer">
      <div>
        <Link className="v-logo" href={b}>
          VERDANT
        </Link>
        <p>
          Less noise. More possibility.
          <br />
          Electric journeys, thoughtfully made.
        </p>
      </div>
      <div>
        <h3>Find your ride</h3>
        <Link href={`${b}/golf-carts`}>All golf carts</Link>
        <Link href={`${b}/golf-carts?category=lifted`}>Lifted collection</Link>
        <Link href={`${b}/contact`}>Fleet inquiries</Link>
      </div>
      <div>
        <h3>Here for the journey</h3>
        {[
          "about",
          "contact",
          "faq",
          "shipping-policy",
          "warranty",
          "privacy",
          "service",
        ].map((p) => (
          <Link key={p} href={`${b}/${p}`}>
            {p === "faq"
              ? "FAQ"
              : p === "service"
                ? "Order terms"
                : p.replaceAll("-", " ").replace(/^./, (c) => c.toUpperCase())}
          </Link>
        ))}
      </div>
      <div className="v-footer-bottom">
        <span>© {new Date().getFullYear()} VERDANT. All rights reserved.</span>
        <span>USD · English</span>
      </div>
    </footer>
  );
}
