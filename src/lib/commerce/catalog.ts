import { cache } from "react";
import { createAdminClient } from "@/lib/supabase/admin";
import { demoProducts } from "@/constants/products";
import { productSchema, type Product } from "./schema";
export const isDemoCatalog = () =>
  process.env.COMMERCE_DEMO_MODE === "true" ||
  !process.env.NEXT_PUBLIC_SUPABASE_URL ||
  !process.env.SUPABASE_SERVICE_ROLE_KEY;
export const listProducts = cache(async (admin = false): Promise<Product[]> => {
  if (!admin && isDemoCatalog()) return demoProducts;
  let query = createAdminClient()
    .from("products")
    .select("*")
    .order("sort_order")
    .order("created_at");
  if (!admin) query = query.eq("status", "published");
  const { data, error } = await query;
  if (error)
    throw new Error(
      "Catalog unavailable. Apply commerce migrations and seed the product catalog.",
    );
  return (data || []).map((p) => ({
    ...productSchema.parse(p),
    id: p.id,
    updated_at: p.updated_at,
  }));
});
export const getProduct = cache(async (slug: string) =>
  (await listProducts()).find((p) => p.slug === slug),
);
export async function getPricedItems(
  items: { sku: string; quantity: number }[],
) {
  const skus = [...new Set(items.map((i) => i.sku))];
  const { data, error } = await createAdminClient()
    .from("products")
    .select("*")
    .in("sku", skus)
    .eq("status", "published");
  if (error) throw new Error("Product pricing unavailable");
  return skus.map((sku) => {
    const p = data?.find((p) => p.sku === sku);
    if (!p) throw new Error(`Product ${sku} is unavailable`);
    const quantity = items
      .filter((i) => i.sku === sku)
      .reduce((n, i) => n + i.quantity, 0);
    if (quantity > 100) throw new Error("Maximum quantity is 100 per model");
    return {
      product_id: p.id,
      sku: p.sku,
      model_code: p.model_code,
      product_name: p.name,
      unit_price_cents: p.price_cents as number,
      quantity,
      image_url: p.media.thumbnail,
    };
  });
}
