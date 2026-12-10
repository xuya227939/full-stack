import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/commerce/config";
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/admin",
        "/api/",
        "/*/account",
        "/*/profile",
        "/*/cart",
        "/*/checkout",
        "/*/signin",
        "/*/forgot-password",
        "/*/reset-password",
      ],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
