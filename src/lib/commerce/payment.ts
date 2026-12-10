import { getStripeClient } from "@/lib/stripe";
import { siteUrl } from "./config";
export interface PaymentGateway {
  createCheckout(input: {
    orderId: string;
    orderNo: string;
    email: string;
    items: {
      product_name: string;
      unit_price_cents: number;
      quantity: number;
    }[];
  }): Promise<{ id: string; url: string }>;
}
export const stripeGateway: PaymentGateway = {
  async createCheckout({ orderId, orderNo, email, items }) {
    const session = await getStripeClient().checkout.sessions.create(
      {
        mode: "payment",
        client_reference_id: orderId,
        customer_email: email,
        metadata: { order_id: orderId, order_no: orderNo },
        payment_intent_data: { metadata: { order_id: orderId } },
        line_items: items.map((i) => ({
          price_data: {
            currency: "usd",
            unit_amount: i.unit_price_cents,
            product_data: { name: i.product_name },
          },
          quantity: i.quantity,
        })),
        success_url: `${siteUrl}/en/checkout/result?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${siteUrl}/en/checkout?cancelled=1`,
        expires_at: Math.floor(Date.now() / 1000) + 86400,
      },
      { idempotencyKey: `checkout:${orderId}` },
    );
    if (!session.url) throw new Error("No checkout URL returned");
    return { id: session.id, url: session.url };
  },
};
