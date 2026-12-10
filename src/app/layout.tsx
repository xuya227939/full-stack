import "./global.css";
import "@/components/commerce/commerce.css";
import Script from "next/script";
import type { Metadata, Viewport } from "next";

import { Toaster } from "@/components/ui/sonner";
import { SessionProvider } from "@/components/providers/SessionProvider";
import { I18nProvider } from "@/components/providers/i18nProvider";
import { Analytics } from "@/components/commerce/analytics";
import CookieBanner from "@/components/commerce/CookieBanner";
import { siteUrl } from "@/lib/commerce/config";
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "VERDANT | Premium electric golf carts",
  description:
    "Thoughtfully designed electric golf carts for the fairway, your neighborhood and the journeys in between.",
  verification: { google: process.env.GOOGLE_SITE_VERIFICATION },
  openGraph: {
    siteName: "VERDANT",
    type: "website",
    title: "VERDANT | Electric journeys, thoughtfully made",
    description: "Premium electric golf carts for your kind of day.",
    images: ["/carts/4-passenger.svg"],
  },
  robots: { index: true, follow: true },
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#234b36",
};
export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <Script
          id="consent-default"
          strategy="beforeInteractive"
        >{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('consent','default',{'analytics_storage':'denied','ad_storage':'denied','ad_user_data':'denied','ad_personalization':'denied'});`}</Script>
        <I18nProvider>
          <SessionProvider>
            {children}
            <Toaster />
            <CookieBanner />
          </SessionProvider>
        </I18nProvider>
        <Analytics />
      </body>
    </html>
  );
}
