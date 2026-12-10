# ERP integration contract

The store owns catalog, inquiries and payment records. The ERP owns downstream order processing and fulfillment. `ErpClient` in `src/lib/commerce/erp.ts` is the vendor adaptation point. No vendor-specific API is assumed.

## Outbound: store → ERP

Configure `ERP_ORDERS_URL` as the HTTPS order-upsert endpoint. Optional `ERP_API_TOKEN` is sent as a bearer token. The store sends JSON:

```json
{
  "event_type": "order.paid",
  "order_no": "VD-20261210-A1B2C3D4E5F6",
  "customer": {
    "email": "customer@example.com",
    "name": "Alex Green",
    "phone": "+15550000000"
  },
  "shipping_address": {
    "country": "US",
    "city": "Irvine",
    "address_line1": "123 Main St",
    "postal_code": "92618"
  },
  "currency": "USD",
  "total_cents": 949900,
  "payment_status": "paid",
  "payment_intent_id": "pi_example",
  "items": [
    {
      "sku": "VD-C4",
      "model_code": "C4",
      "quantity": 1,
      "unit_price_cents": 949900
    }
  ]
}
```

Respond with HTTP 2xx and `{ "erp_order_id": "YOUR-ERP-ID" }`. Upsert by `order_no`; never create a second ERP order on retries. Headers include `Idempotency-Key: <order_no>`, `X-ERP-Timestamp` (Unix seconds) and `X-ERP-Signature`. Full refunds send `order.refunded`, `payment_status: refunded`, and idempotency key `<order_no>:refund`. The ERP should update the existing order and stop fulfillment or flag it for review as appropriate.

Signature formula for both directions:

```text
hex(HMAC-SHA256(ERP_WEBHOOK_SECRET, timestamp + "." + exact_raw_request_body))
```

## Inbound: ERP → store

POST `/api/erp/webhook`, `Content-Type: application/json`, with the same two signature headers. Timestamps must be within five minutes. Use a globally unique, stable `event_id` for retries.

```json
{
  "event_id": "erp-shipment-123-v1",
  "order_no": "VD-20261210-A1B2C3D4E5F6",
  "erp_order_id": "YOUR-ERP-ID",
  "erp_status": "Dispatched",
  "fulfillment_status": "shipped",
  "tracking_carrier": "Example Freight",
  "tracking_number": "TRACK-123",
  "occurred_at": "2026-12-10T04:00:00Z"
}
```

Fulfillment values: `unfulfilled`, `processing`, `shipped`, `delivered`. State only moves forward. Old `occurred_at` values and duplicate event IDs are acknowledged without applying changes. ERP identity mismatches, unknown/unpaid orders and invalid payloads fail. Return body `{ "received": true, "applied": true|false }`. Signature errors return 401; validation errors return 400; transient storage/processing errors return 503 and must be retried. Re-sign retries with a fresh timestamp, keeping the original `event_id` and `occurred_at`.

## Reliability and operations

Paid status and ERP/email outbox jobs commit in one database transaction. The cron worker claims at most ten jobs with a five-minute lease, retrying up to eight attempts with exponential backoff. A crashed final lease becomes a dead job. Repeated outbound deliveries require the ERP to honor the idempotency key. Resend requests use stable idempotency keys (provider retention limits apply). Failed jobs and synchronization audits are visible in `/admin/sync`; manual retries enqueue work for the next cron run. Exhausted jobs trigger a sales-mailbox alert when email service is working.

The worker also checks up to twenty old unpaid Stripe sessions each run to recover missed payment callbacks or mark expired sessions failed. Operationally compare Stripe payments/refunds with `orders` daily; partial refunds remain `paid` and need operator reconciliation because this lightweight model has no partial-refund state. Do not retry payment creation to investigate an existing successful charge.

Use a staging ERP and Stripe test mode first. Verify a paid order, duplicate callback, network timeout, ERP idempotent retry, shipped event, stale event and full-refund update before enabling live keys.
