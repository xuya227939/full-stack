import type { MetadataRoute } from "next";
import { listProducts, isDemoCatalog } from "@/lib/commerce/catalog";
import { siteUrl } from "@/lib/commerce/config";
export const revalidate = 300;
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = [
      "",
      "/golf-carts",
      "/about",
      "/contact",
      "/faq",
      "/shipping-policy",
      "/warranty",
      "/privacy",
      "/service",
    ],
    products = await listProducts();
  return [
    ...pages.map((p) => ({
      url: `${siteUrl}/en${p}`,
      changeFrequency: "weekly" as const,
      priority: p ? 0.7 : 1,
    })),
    ...products.map((p) => ({
      url: `${siteUrl}/en/product/${p.slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.8,
      ...(p.updated_at && !isDemoCatalog()
        ? { lastModified: new Date(p.updated_at) }
        : {}),
    })),
  ];
}
