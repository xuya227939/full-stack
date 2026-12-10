import { createAdminClient } from "@/lib/supabase/admin";
import { sendEmail } from "@/lib/resend";
import { erpClient } from "./erp";
import { money } from "./schema";
const escape = (value: unknown) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );
async function deliverEmail(
  payload: Record<string, string>,
  idempotencyKey: string,
) {
  const db = createAdminClient();
  let to = "",
    subject = "",
    body = "";
  if (payload.quote_id) {
    const { data: q, error } = await db
      .from("quotes")
      .select("*")
      .eq("id", payload.quote_id)
      .single();
    if (error) throw error;
    const sales = payload.template === "quote-sales";
    to = sales ? process.env.SALES_EMAIL || "" : q.email;
    subject = sales
      ? `New inquiry ${q.quote_no}`
      : `We received your inquiry · ${q.quote_no}`;
    body = sales
      ? Object.entries(q)
          .filter(([k]) => !["internal_notes", "user_id"].includes(k))
          .map(([k, v]) => `<p><b>${escape(k)}</b>: ${escape(v)}</p>`)
          .join("")
      : `<p>Hello ${escape(q.first_name)},</p><p>Thank you for your interest in ${escape(q.product_model)}. Your inquiry reference is <b>${escape(q.quote_no)}</b>. Our team will review your requirements and reply by email.</p>`;
  } else {
    const { data: o, error } = await db
      .from("orders")
      .select("*")
      .eq("id", payload.order_id)
      .single();
    if (error) throw error;
    to = o.customer_email;
    if (payload.template === "payment-link") {
      subject = `Your payment link · ${o.order_no}`;
      body = `<p>Your agreed order total is ${escape(money(o.total_cents))} USD.</p><p><a href="${escape(o.payment_link_url)}">Review and securely pay your order</a></p><p>This checkout link expires after 24 hours. Contact us for a replacement.</p>`;
    } else if (payload.template === "shipped") {
      subject = `Your order is on its way · ${o.order_no}`;
      body = `<p>Carrier: ${escape(o.tracking_carrier || "To be confirmed")}</p><p>Tracking number: ${escape(o.tracking_number || "To be confirmed")}</p>`;
    } else {
      subject = `Payment received · ${o.order_no}`;
      body = `<p>Thank you, ${escape(o.customer_name)}. We received ${escape(money(o.total_cents))} USD for order ${escape(o.order_no)}.</p><p>Our team will coordinate delivery with you. Sign in to your account to view order progress.</p>`;
    }
  }
  if (!to) throw new Error("Sales email is not configured");
  await sendEmail({
    to,
    subject,
    idempotencyKey,
    html: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:32px;color:#173e32"><h1>VERDANT</h1>${body}<p>Electric journeys, thoughtfully made.</p></div>`,
  });
}
export async function runCommerceJobs() {
  const db = createAdminClient();
  const { data: jobs, error } = await db.rpc("commerce_claim_jobs");
  if (error) throw error;
  for (const job of jobs || []) {
    try {
      if (job.kind === "email") await deliverEmail(job.payload, job.dedupe_key);
      else {
        const { data: order, error: orderError } = await db
          .from("orders")
          .select("*,order_items(*)")
          .eq("id", job.payload.order_id)
          .single();
        if (orderError) throw orderError;
        if (!["paid", "refunded"].includes(order.payment_status))
          throw new Error("Order is not paid");
        // Adapter receives a deliberately limited, stable ERP contract.
        const outbound = {
          event_type:
            order.payment_status === "refunded"
              ? "order.refunded"
              : "order.paid",
          order_no: order.order_no,
          customer: {
            email: order.customer_email,
            name: order.customer_name,
            phone: order.customer_phone,
          },
          shipping_address: order.shipping_address,
          currency: order.currency,
          total_cents: order.total_cents,
          payment_status: order.payment_status,
          payment_intent_id: order.payment_intent_id,
          items: order.order_items.map((i: Record<string, unknown>) => ({
            sku: i.sku,
            model_code: i.model_code,
            quantity: i.quantity,
            unit_price_cents: i.unit_price_cents,
          })),
        };
        const result = await erpClient.pushOrder(outbound);
        const { error: updateError } = await db
          .from("orders")
          .update({
            erp_order_id: result.erp_order_id,
            erp_sync_status: "synced",
          })
          .eq("id", order.id);
        if (updateError) throw updateError;
        const { error: logError } = await db
          .from("erp_sync_logs")
          .insert({
            order_id: order.id,
            direction: "outbound",
            event_type: outbound.event_type,
            request_payload: outbound,
            response_payload: result,
            http_status: 200,
            status: "success",
            retry_count: job.attempts - 1,
          });
        if (logError) throw logError;
      }
      const { error: doneError } = await db
        .from("commerce_jobs")
        .update({ status: "success", last_error: null })
        .eq("id", job.id)
        .eq("attempts", job.attempts);
      if (doneError) throw doneError;
    } catch (e) {
      const message = e instanceof Error ? e.message : "Job failed",
        dead = job.attempts >= 8,
        next = new Date(
          Date.now() + Math.min(86400, 60 * 2 ** job.attempts) * 1000,
        ).toISOString();
      const { error: failureError } = await db
        .from("commerce_jobs")
        .update({
          status: dead ? "dead" : "failed",
          last_error: message.slice(0, 1000),
          next_retry_at: next,
        })
        .eq("id", job.id)
        .eq("attempts", job.attempts);
      if (failureError) throw failureError;
      if (job.kind === "erp") {
        await db
          .from("orders")
          .update({ erp_sync_status: "failed" })
          .eq("id", job.payload.order_id);
        await db
          .from("erp_sync_logs")
          .insert({
            order_id: job.payload.order_id,
            direction: "outbound",
            event_type: "order.paid",
            request_payload: { order_id: job.payload.order_id },
            response_payload: { error: message },
            status: "failed",
            retry_count: job.attempts,
            next_retry_at: next,
          });
      }
    }
  }
  const { data: dead } = await db
    .from("commerce_jobs")
    .select("id,kind")
    .eq("status", "dead")
    .is("alerted_at", null)
    .limit(20);
  if (dead?.length && process.env.SALES_EMAIL) {
    await sendEmail({
      to: process.env.SALES_EMAIL,
      subject: "VERDANT commerce jobs need attention",
      html: `<p>${dead.length} delivery jobs exhausted retries. Review /admin/sync and retry after fixing the connection.</p>`,
    });
    await db
      .from("commerce_jobs")
      .update({ alerted_at: new Date().toISOString() })
      .in(
        "id",
        dead.map((j) => j.id),
      );
  }
  return { processed: jobs?.length || 0 };
}
