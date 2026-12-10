"use client";
export default function AdminError({ reset }: { reset: () => void }) {
  return (
    <div className="verdant v-error-page">
      <h1>Operations temporarily unavailable.</h1>
      <p>
        Check database migrations and service configuration, then try again.
      </p>
      <button className="v-button" onClick={reset}>
        Try again
      </button>
    </div>
  );
}
