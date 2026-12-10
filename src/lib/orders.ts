import { createAdminClient } from "@/lib/supabase/admin";
import { getPricedItems } from "./commerce/catalog";
import { stripeGateway } from "./commerce/payment";
import { checkoutSchema, paymentLinkSchema } from "./commerce/schema";
import { HttpError } from "./commerce/http";
import type { z } from "zod";
export async function createCheckout(
  input: z.infer<typeof checkoutSchema> | z.infer<typeof paymentLinkSchema>,
  userId: string | null,
  admin = false,
) {
  if (!process.env.STRIPE_SECRET_KEY)
    throw new HttpError(
      503,
      "Payments are being configured. Please request a quote.",
    );
  const parsed = admin
    ? paymentLinkSchema.parse(input)
    : checkoutSchema.parse(input);
  const db = createAdminClient();
  const items = await getPricedItems(parsed.items);
  const negotiated = admin
    ? (parsed as z.infer<typeof paymentLinkSchema>).unit_prices
    : undefined;
  if (negotiated)
    for (const item of items) {
      if (negotiated[item.sku] !== undefined)
        item.unit_price_cents = negotiated[item.sku];
    }
  let customerUserId = userId;
  const quoteId = admin
    ? (parsed as z.infer<typeof paymentLinkSchema>).quote_id || null
    : null;
  if (quoteId) {
    const { data, error } = await db
      .from("quotes")
      .select("email,user_id")
      .eq("id", quoteId)
      .single();
    if (error || data.email.toLowerCase() !== parsed.email.toLowerCase())
      throw new HttpError(400, "Quote customer email does not match");
    customerUserId = data.user_id;
  }
  const total = items.reduce(
    (sum, i) => sum + i.unit_price_cents * i.quantity,
    0,
  );
  if (!Number.isSafeInteger(total) || total > 99999999)
    throw new HttpError(400, "Please request a quote for this order size");
  const { data: order, error } = await db.rpc("commerce_create_order", {
    p_order: {
      user_id: customerUserId,
      purchase_mode: parsed.purchase_mode,
      source: admin ? "admin_payment_link" : "storefront",
      quote_id: quoteId,
      customer_email: parsed.email,
      customer_name: parsed.shipping_address.recipient_name,
      customer_phone: parsed.shipping_address.phone,
      shipping_address: parsed.shipping_address,
      subtotal_cents: total,
      total_cents: total,
    },
    p_items: items,
  });
  if (error) throw new Error("Order could not be created");
  const session = await stripeGateway.createCheckout({
    orderId: order.id,
    orderNo: order.order_no,
    email: parsed.email,
    items,
  });
  const { error: saveError } = await db
    .from("orders")
    .update({ payment_session_id: session.id, payment_link_url: session.url })
    .eq("id", order.id);
  if (saveError) throw new Error("Payment session could not be saved");
  if (admin) {
    const { error: queueError } = await db
      .from("commerce_jobs")
      .insert({
        dedupe_key: `payment-link:${order.id}`,
        kind: "email",
        payload: { template: "payment-link", order_id: order.id },
      });
    if (queueError) throw new Error("Payment link email could not be queued");
  }
  return { order_no: order.order_no, url: session.url };
}
