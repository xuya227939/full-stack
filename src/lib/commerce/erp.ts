import { createHmac, timingSafeEqual } from "node:crypto";
export function signErp(body: string, timestamp: string, secret: string) {
  return createHmac("sha256", secret)
    .update(`${timestamp}.${body}`)
    .digest("hex");
}
export function verifyErp(
  body: string,
  timestamp: string | null,
  signature: string | null,
  secret: string,
  now = Date.now(),
) {
  if (
    !timestamp ||
    !/^\d{10}$/.test(timestamp) ||
    !signature ||
    !/^[a-f0-9]{64}$/i.test(signature) ||
    Math.abs(now / 1000 - Number(timestamp)) > 300
  )
    return false;
  return timingSafeEqual(
    Buffer.from(signErp(body, timestamp, secret), "hex"),
    Buffer.from(signature, "hex"),
  );
}
export interface ErpClient {
  pushOrder(order: Record<string, unknown>): Promise<{ erp_order_id: string }>;
}
export const erpClient: ErpClient = {
  async pushOrder(order) {
    const url = process.env.ERP_ORDERS_URL,
      secret = process.env.ERP_WEBHOOK_SECRET;
    if (!url || !secret) throw new Error("ERP connection is not configured");
    if (new URL(url).protocol !== "https:")
      throw new Error("ERP endpoint must use HTTPS");
    const body = JSON.stringify(order),
      timestamp = String(Math.floor(Date.now() / 1000));
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-ERP-Timestamp": timestamp,
        "X-ERP-Signature": signErp(body, timestamp, secret),
        "Idempotency-Key": `${order.order_no}${order.event_type === "order.refunded" ? ":refund" : ""}`,
        ...(process.env.ERP_API_TOKEN
          ? { Authorization: `Bearer ${process.env.ERP_API_TOKEN}` }
          : {}),
      },
      body,
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) throw new Error(`ERP HTTP ${response.status}`);
    const data = await response.json();
    if (typeof data.erp_order_id !== "string")
      throw new Error("ERP response requires erp_order_id");
    return data;
  },
};
