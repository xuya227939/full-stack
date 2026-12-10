import { createAdminClient } from "@/lib/supabase/admin";
import { getStripeClient } from "@/lib/stripe";
export async function reconcilePayments() {
  if (!process.env.STRIPE_SECRET_KEY) return { checked: 0 };
  const db = createAdminClient();
  const { data, error } = await db
    .from("orders")
    .select("id,payment_session_id")
    .eq("payment_status", "unpaid")
    .not("payment_session_id", "is", null)
    .lt("created_at", new Date(Date.now() - 300000).toISOString())
    .order("updated_at")
    .limit(20);
  if (error) throw error;
  for (const order of data || []) {
    const session = await getStripeClient().checkout.sessions.retrieve(
      order.payment_session_id,
    );
    if (session.payment_status === "paid") {
      const { error } = await db.rpc("commerce_complete_payment", {
        p_event_id: `reconcile:${session.id}`,
        p_order_id: order.id,
        p_session_id: session.id,
        p_amount: session.amount_total,
        p_currency: session.currency,
        p_intent:
          typeof session.payment_intent === "string"
            ? session.payment_intent
            : session.payment_intent?.id || null,
      });
      if (error) throw error;
    } else {
      const { error } = await db
        .from("orders")
        .update(
          session.status === "expired"
            ? { payment_status: "failed" }
            : { updated_at: new Date().toISOString() },
        )
        .eq("id", order.id)
        .eq("payment_status", "unpaid");
      if (error) throw error;
    }
  }
  return { checked: data?.length || 0 };
}
