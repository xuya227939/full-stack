import Link from "next/link";
export default function NotFound() {
  return (
    <div className="verdant v-error-page">
      <span className="v-eyebrow">404 / A DIFFERENT PATH</span>
      <h1>Let’s find your way.</h1>
      <p>The page you’re looking for isn’t here.</p>
      <Link className="v-button" href="/en/golf-carts">
        Explore the collection ↗
      </Link>
    </div>
  );
}
