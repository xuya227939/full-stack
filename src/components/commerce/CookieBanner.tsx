"use client";
import { useState, useEffect } from "react";
export default function CookieBanner() {
  const [show, setShow] = useState(false);
  function update(value: string) {
    const w = window as unknown as { gtag?: (...args: unknown[]) => void };
    w.gtag?.("consent", "update", {
      analytics_storage: value === "accepted" ? "granted" : "denied",
    });
  }
  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_GA4_ID) return;
    const value = localStorage.getItem("verdant-analytics");
    if (value) update(value);
    else setShow(true);
  }, []);
  function choose(value: string) {
    localStorage.setItem("verdant-analytics", value);
    update(value);
    setShow(false);
  }
  if (!show) return null;
  return (
    <div
      className="verdant v-cookie"
      role="region"
      aria-label="Analytics preferences"
    >
      <p>
        We use essential storage for your cart and sign-in. With your
        permission, we also use analytics to understand how our store is used.
      </p>
      <button className="v-button" onClick={() => choose("accepted")}>
        Accept analytics
      </button>
      <button className="v-text-button" onClick={() => choose("declined")}>
        Essential only
      </button>
    </div>
  );
}
