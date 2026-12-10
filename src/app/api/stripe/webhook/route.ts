import { NextResponse } from "next/server";
import { getStripeClient } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import type Stripe from "stripe";
export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret)
    return NextResponse.json(
      { error: "Webhook is not configured" },
      { status: 503 },
    );
  let event: Stripe.Event;
  try {
    event = getStripeClient().webhooks.constructEvent(
      await request.text(),
      request.headers.get("stripe-signature") || "",
      secret,
    );
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }
  try {
    if (
      event.type === "checkout.session.completed" ||
      event.type === "checkout.session.async_payment_succeeded"
    ) {
      const session = event.data.object as Stripe.Checkout.Session;
      if (session.mode !== "payment" || !session.metadata?.order_id)
        return NextResponse.json({ received: true });
      if (session.payment_status !== "paid")
        return NextResponse.json({ received: true });
      const { error } = await createAdminClient().rpc(
        "commerce_complete_payment",
        {
          p_event_id: event.id,
          p_order_id: session.metadata.order_id,
          p_session_id: session.id,
          p_amount: session.amount_total,
          p_currency: session.currency,
          p_intent:
            typeof session.payment_intent === "string"
              ? session.payment_intent
              : session.payment_intent?.id || null,
        },
      );
      if (error) throw new Error(error.message);
    }
    if (
      event.type === "checkout.session.expired" ||
      event.type === "checkout.session.async_payment_failed"
    ) {
      const session = event.data.object as Stripe.Checkout.Session;
      if (session.metadata?.order_id) {
        const { error } = await createAdminClient()
          .from("orders")
          .update({ payment_status: "failed" })
          .eq("id", session.metadata.order_id)
          .eq("payment_session_id", session.id)
          .eq("payment_status", "unpaid");
        if (error) throw error;
      }
    }
    if (event.type === "charge.refunded") {
      const charge = event.data.object as Stripe.Charge,
        intent =
          typeof charge.payment_intent === "string"
            ? charge.payment_intent
            : charge.payment_intent?.id;
      if (intent) {
        // A refund may arrive before checkout.session.completed. Recover the paid
        // transition from Stripe first, so notification order cannot lose a refund.
        const payment = await getStripeClient().paymentIntents.retrieve(intent);
        if (payment.metadata.order_id) {
          const db = createAdminClient();
          const { data: order, error: lookupError } = await db
            .from("orders")
            .select("id,payment_status,payment_session_id")
            .eq("id", payment.metadata.order_id)
            .single();
          if (lookupError) throw lookupError;
          if (order.payment_status === "unpaid") {
            if (!order.payment_session_id)
              throw new Error("Payment session is not yet saved");
            const checkout = await getStripeClient().checkout.sessions.retrieve(
              order.payment_session_id,
            );
            if (checkout.payment_status !== "paid")
              throw new Error("Refund payment is not yet confirmed");
            const { error: recoveryError } = await db.rpc(
              "commerce_complete_payment",
              {
                p_event_id: `refund-recovery:${event.id}`,
                p_order_id: order.id,
                p_session_id: checkout.id,
                p_amount: checkout.amount_total,
                p_currency: checkout.currency,
                p_intent: intent,
              },
            );
            if (recoveryError) throw recoveryError;
          }
        }
        const { error } = await createAdminClient().rpc("commerce_refund", {
          p_event_id: event.id,
          p_intent: intent,
          p_amount: charge.amount_refunded,
          p_currency: charge.currency,
        });
        if (error) throw error;
      }
    }
    return NextResponse.json({ received: true });
  } catch (e) {
    console.error(
      "[Stripe webhook]",
      e instanceof Error ? e.message : "Processing failed",
    );
    return NextResponse.json(
      { error: "Processing failed; retry required" },
      { status: 500 },
    );
  }
}
