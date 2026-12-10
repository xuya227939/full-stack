import { z } from "zod";
export const categoryIds = [
  "2-passenger",
  "4-passenger",
  "6-passenger",
  "8-passenger",
  "lifted",
  "utility",
  "street-legal",
] as const;
export const mediaUrl = z
  .string()
  .max(2048)
  .refine(
    (v) =>
      /^\/carts\/[a-z0-9-]+\.svg$/.test(v) ||
      (() => {
        try {
          return new URL(v).protocol === "https:";
        } catch {
          return false;
        }
      })(),
    "Use HTTPS media or a local cart illustration",
  );
export const productSchema = z.object({
  id: z.string().uuid().optional(),
  slug: z
    .string()
    .min(1)
    .max(100)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  sku: z.string().min(1).max(80),
  model_code: z.string().min(1).max(80),
  name: z.string().min(1).max(160),
  category: z.enum(categoryIds),
  is_street_legal: z.boolean().default(false),
  price_cents: z.number().int().min(100).max(100000000),
  compare_at_price_cents: z.number().int().positive().nullable().default(null),
  status: z.enum(["draft", "published", "archived"]).default("draft"),
  is_featured: z.boolean().default(false),
  is_bestseller: z.boolean().default(false),
  sort_order: z.number().int().default(0),
  media: z.object({
    images: z.array(mediaUrl).min(1).max(12),
    thumbnail: mediaUrl,
    videoUrl: mediaUrl.optional(),
  }),
  highlights: z.array(z.string().max(300)).max(12).default([]),
  specs: z.record(z.string().max(200)).default({}),
  accessories: z.array(z.string().max(300)).default([]),
  use_cases: z.array(z.string().max(200)).default([]),
  faqs: z
    .array(
      z.object({ question: z.string().max(300), answer: z.string().max(2000) }),
    )
    .default([]),
  warranty_summary: z.string().max(3000).default(""),
  description: z.string().max(15000).default(""),
  related_product_ids: z.array(z.string().uuid()).default([]),
});
export type Product = z.infer<typeof productSchema> & {
  id: string;
  updated_at?: string;
};
export const quoteSchema = z.object({
  first_name: z.string().trim().min(1).max(80),
  last_name: z.string().trim().min(1).max(80),
  email: z.string().trim().email().max(254),
  phone_whatsapp: z.string().trim().min(5).max(40),
  country: z.string().trim().min(2).max(80),
  company_name: z.string().trim().max(160).optional(),
  product_id: z.string().uuid().nullable().optional(),
  product_model: z.string().trim().min(1).max(160),
  quantity: z.number().int().min(1).max(100),
  shipping_destination: z.string().trim().min(5).max(600),
  additional_requirements: z.string().trim().max(4000).default(""),
  website: z.string().max(0).optional(),
});
export const addressSchema = z.object({
  recipient_name: z.string().trim().min(1).max(120),
  phone: z.string().trim().min(5).max(40),
  country: z
    .string()
    .length(2)
    .transform((v) => v.toUpperCase()),
  state: z.string().trim().max(120),
  city: z.string().trim().min(1).max(120),
  address_line1: z.string().trim().min(3).max(250),
  address_line2: z.string().trim().max(250).default(""),
  postal_code: z.string().trim().min(2).max(30),
  is_default: z.boolean().default(false),
});
export const checkoutSchema = z.object({
  purchase_mode: z.enum(["cart", "buy_now"]).default("cart"),
  items: z
    .array(
      z.object({
        sku: z.string().min(1).max(80),
        quantity: z.number().int().min(1).max(100),
      }),
    )
    .min(1)
    .max(30),
  email: z.string().trim().email().max(254),
  shipping_address: addressSchema,
  lang: z.literal("en").default("en"),
});
export const paymentLinkSchema = checkoutSchema.extend({
  quote_id: z.string().uuid().nullable().optional(),
  unit_prices: z.record(z.number().int().min(100).max(100000000)).optional(),
});
export const quoteStatuses = [
  "new",
  "contacted",
  "quoted",
  "converted_to_order",
  "closed",
] as const;
export const erpEventSchema = z.object({
  event_id: z.string().min(1).max(120),
  order_no: z.string().min(1).max(80),
  erp_order_id: z.string().min(1).max(120),
  erp_status: z.string().max(120),
  fulfillment_status: z.enum([
    "unfulfilled",
    "processing",
    "shipped",
    "delivered",
  ]),
  tracking_carrier: z.string().max(100).nullable().optional(),
  tracking_number: z.string().max(150).nullable().optional(),
  occurred_at: z.string().datetime(),
});
export const money = (cents: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: cents % 100 ? 2 : 0,
    maximumFractionDigits: cents % 100 ? 2 : 0,
  }).format(cents / 100);
