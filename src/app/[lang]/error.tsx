"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="verdant v-error-page">
      <h1>A brief pause.</h1>
      <p>We couldn’t load this page. Please try again shortly.</p>
      <button className="v-button" onClick={reset}>
        Try again
      </button>
      <a className="v-text-button" href="/en">
        Return home
      </a>
    </div>
  );
}
