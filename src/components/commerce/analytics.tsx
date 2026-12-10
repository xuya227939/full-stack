"use client";
import { useEffect } from "react";
import Script from "next/script";
import { usePathname } from "next/navigation";
export function track(event: string, data: Record<string, unknown>) {
  const w = window as unknown as { gtag?: (...args: unknown[]) => void };
  w.gtag?.("event", event, data);
}
export function TrackView({
  sku,
  name,
  price,
}: {
  sku: string;
  name: string;
  price: number;
}) {
  useEffect(() => {
    track("view_item", {
      currency: "USD",
      value: price / 100,
      items: [{ item_id: sku, item_name: name, price: price / 100 }],
    });
  }, [sku, name, price]);
  return null;
}
export function Analytics() {
  const path = usePathname();
  const id = process.env.NEXT_PUBLIC_GA4_ID;
  if (!id || !/^G-[A-Z0-9]+$/.test(id) || path?.includes("reset-password"))
    return null;
  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${id}`}
        strategy="afterInteractive"
      />
      <Script
        id="verdant-ga"
        strategy="afterInteractive"
      >{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${id}',{page_location:window.location.origin+window.location.pathname});`}</Script>
    </>
  );
}
