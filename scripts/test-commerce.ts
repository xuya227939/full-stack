import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { signErp, verifyErp } from "../src/lib/commerce/erp";
import {
  checkoutSchema,
  quoteSchema,
  productSchema,
} from "../src/lib/commerce/schema";
import { demoProducts } from "../src/constants/products";

test("ERP HMAC rejects changed payloads, expired timestamps and malformed signatures", () => {
  const body = '{"order_no":"VD-TEST"}',
    time = "1800000000",
    secret = "test-only";
  const signature = signErp(body, time, secret);
  assert.equal(verifyErp(body, time, signature, secret, 1800000000000), true);
  assert.equal(
    verifyErp(body + " ", time, signature, secret, 1800000000000),
    false,
  );
  assert.equal(verifyErp(body, time, signature, secret, 1800000400000), false);
  assert.equal(verifyErp(body, time, "bad", secret, 1800000000000), false);
  assert.equal(
    verifyErp(body, "1800000000.1", signature, secret, 1800000000000),
    false,
  );
});
test("Untrusted checkout amounts are stripped and fractional quantities rejected", () => {
  const body = {
    email: "a@example.com",
    items: [{ sku: "VD-C4", quantity: 1, price_cents: 1 }],
    total_cents: 1,
    shipping_address: {
      recipient_name: "A Customer",
      phone: "12345678",
      country: "us",
      state: "CA",
      city: "Irvine",
      address_line1: "123 Main St",
      postal_code: "92618",
    },
  };
  const parsed = checkoutSchema.parse(body);
  assert.equal("total_cents" in parsed, false);
  assert.equal("price_cents" in parsed.items[0], false);
  assert.equal(parsed.shipping_address.country, "US");
  assert.equal(
    checkoutSchema.safeParse({
      ...body,
      items: [{ sku: "VD-C4", quantity: 1.5 }],
    }).success,
    false,
  );
  assert.equal(quoteSchema.safeParse({}).success, false);
  assert.equal(
    productSchema.safeParse({
      ...demoProducts[0],
      media: {
        images: ["javascript:alert(1)"],
        thumbnail: "javascript:alert(1)",
      },
    }).success,
    false,
  );
});

test("Postgres migration: atomic orders, callback idempotency, outbox, ERP ordering and RLS", async () => {
  const db = new PGlite({ extensions: { pgcrypto } });
  try {
    await db.exec(
      `CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS; CREATE SCHEMA auth; CREATE TABLE auth.users(id uuid PRIMARY KEY); CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$; GRANT USAGE ON SCHEMA public,auth TO anon,authenticated,service_role; GRANT EXECUTE ON FUNCTION auth.uid() TO authenticated;`,
    );
    await db.exec(
      await readFile(
        new URL(
          "../supabase/migrations/001_initial_schema.sql",
          import.meta.url,
        ),
        "utf8",
      ),
    );
    await db.exec(
      await readFile(
        new URL(
          "../supabase/migrations/002_golf_cart_commerce.sql",
          import.meta.url,
        ),
        "utf8",
      ),
    );
    const uid = "10000000-0000-4000-8000-000000000001",
      other = "10000000-0000-4000-8000-000000000002",
      pid = demoProducts[0].id;
    await db.query("INSERT INTO auth.users(id) VALUES($1),($2)", [uid, other]);
    await db.query(
      "INSERT INTO products(id,slug,sku,model_code,name,category,price_cents,media,status) VALUES($1,'test','TEST','T2','Test model','2-passenger',10000,'{}','published')",
      [pid],
    );
    const order = {
      user_id: uid,
      source: "storefront",
      customer_email: "a@example.com",
      customer_name: "A Customer",
      customer_phone: "12345",
      shipping_address: { city: "Test" },
      subtotal_cents: 20000,
      total_cents: 20000,
    };
    const items = [
      {
        product_id: pid,
        sku: "TEST",
        model_code: "T2",
        product_name: "Test model",
        unit_price_cents: 10000,
        quantity: 2,
        image_url: "/carts/2-passenger.svg",
      },
    ];
    await assert.rejects(
      db.query("SELECT commerce_create_order($1,$2)", [
        { ...order, total_cents: 1 },
        items,
      ]),
      /Invalid total/,
    );
    let count = await db.query<{ count: number }>(
      "SELECT count(*)::int AS count FROM orders",
    );
    assert.equal(count.rows[0].count, 0);
    const created = await db.query<{ o: { id: string; order_no: string } }>(
      "SELECT commerce_create_order($1,$2) AS o",
      [order, items],
    );
    const id = created.rows[0].o.id,
      no = created.rows[0].o.order_no;
    await db.query(
      "UPDATE orders SET payment_session_id='cs_test' WHERE id=$1",
      [id],
    );
    await assert.rejects(
      db.query(
        "SELECT commerce_complete_payment('evt-wrong',$1,'cs_test',1,'usd','pi_test')",
        [id],
      ),
      /Payment mismatch/,
    );
    await assert.rejects(
      db.query(
        "SELECT commerce_complete_payment('evt-session',$1,'cs_other',20000,'usd','pi_test')",
        [id],
      ),
      /Payment mismatch/,
    );
    await db.query(
      "SELECT commerce_complete_payment('evt-1',$1,'cs_test',20000,'usd','pi_test')",
      [id],
    );
    await db.query(
      "SELECT commerce_complete_payment('evt-1',$1,'cs_test',20000,'usd','pi_test')",
      [id],
    );
    await db.query(
      "SELECT commerce_complete_payment('evt-2',$1,'cs_test',20000,'USD','pi_test')",
      [id],
    );
    count = await db.query<{ count: number }>(
      "SELECT count(*)::int AS count FROM commerce_jobs",
    );
    assert.equal(count.rows[0].count, 2);
    const event = {
      event_id: "ship-1",
      order_no: no,
      erp_order_id: "ERP-1",
      erp_status: "Dispatched",
      fulfillment_status: "shipped",
      tracking_number: "TRACK-1",
      occurred_at: "2026-12-10T04:00:00Z",
    };
    await db.query("SELECT commerce_erp_event($1)", [event]);
    await db.query("SELECT commerce_erp_event($1)", [event]);
    await db.query("SELECT commerce_erp_event($1)", [
      {
        ...event,
        event_id: "old-1",
        fulfillment_status: "processing",
        occurred_at: "2026-12-10T03:00:00Z",
      },
    ]);
    await db.query("SELECT commerce_erp_event($1)", [
      {
        ...event,
        event_id: "regression",
        fulfillment_status: "processing",
        occurred_at: "2026-12-10T05:00:00Z",
      },
    ]);
    const saved = await db.query<{ fulfillment_status: string }>(
      "SELECT fulfillment_status FROM orders WHERE id=$1",
      [id],
    );
    assert.equal(saved.rows[0].fulfillment_status, "shipped");
    count = await db.query<{ count: number }>(
      "SELECT count(*)::int AS count FROM commerce_jobs WHERE dedupe_key LIKE 'shipped:%'",
    );
    assert.equal(count.rows[0].count, 1);
    await db.exec("SET ROLE anon;");
    await assert.rejects(db.query("SELECT * FROM orders"), /permission denied/);
    await assert.rejects(
      db.query("SELECT commerce_claim_jobs()"),
      /permission denied/,
    );
    await db.exec("RESET ROLE;");
    await db.query("SELECT set_config('request.jwt.claim.sub',$1,false)", [
      other,
    ]);
    await db.exec("SET ROLE authenticated;");
    count = await db.query<{ count: number }>(
      "SELECT count(*)::int AS count FROM orders",
    );
    assert.equal(count.rows[0].count, 0);
    await assert.rejects(
      db.query(
        "INSERT INTO commerce_roles(user_id,role) VALUES('10000000-0000-4000-8000-000000000002','admin')",
      ),
      /permission denied/,
    );
    await assert.rejects(
      db.query("SELECT internal_notes FROM quotes"),
      /permission denied/,
    );
    await db.exec("RESET ROLE;");
    await db.query("SELECT set_config('request.jwt.claim.sub',$1,false)", [
      uid,
    ]);
    await db.exec("SET ROLE authenticated;");
    count = await db.query<{ count: number }>(
      "SELECT count(*)::int AS count FROM orders",
    );
    assert.equal(count.rows[0].count, 1);
    await db.exec("RESET ROLE;");
    const claimed = await db.query("SELECT * FROM commerce_claim_jobs()");
    assert.equal(claimed.rows.length, 3);
    assert.equal(
      (await db.query("SELECT * FROM commerce_claim_jobs()")).rows.length,
      0,
    );
    await db.exec(
      "UPDATE commerce_jobs SET attempts=8,next_retry_at=now()-interval '1 minute' WHERE status='processing';",
    );
    await db.query("SELECT * FROM commerce_claim_jobs()");
    count = await db.query<{ count: number }>(
      "SELECT count(*)::int AS count FROM commerce_jobs WHERE status='dead'",
    );
    assert.equal(count.rows[0].count, 3);
    // Refund callbacks are idempotent, validate currency, and enqueue an ERP correction.
    await assert.rejects(
      db.query("SELECT commerce_refund('refund-wrong','pi_test',20000,'eur')"),
      /Refund mismatch/,
    );
    await db.query(
      "SELECT commerce_refund('refund-partial','pi_test',10000,'usd')",
    );
    assert.equal(
      (
        await db.query<{ payment_status: string }>(
          "SELECT payment_status FROM orders WHERE id=$1",
          [id],
        )
      ).rows[0].payment_status,
      "paid",
    );
    await db.query(
      "SELECT commerce_refund('refund-full','pi_test',20000,'usd')",
    );
    await db.query(
      "SELECT commerce_refund('refund-full','pi_test',20000,'usd')",
    );
    assert.equal(
      (
        await db.query<{ payment_status: string }>(
          "SELECT payment_status FROM orders WHERE id=$1",
          [id],
        )
      ).rows[0].payment_status,
      "refunded",
    );
    assert.equal(
      (
        await db.query<{ count: number }>(
          "SELECT count(*)::int AS count FROM commerce_jobs WHERE dedupe_key LIKE 'erp-refund:%'",
        )
      ).rows[0].count,
      1,
    );
    // A delayed paid event after a refund must acknowledge without downgrading it.
    await db.query(
      "SELECT commerce_complete_payment('evt-late',$1,'cs_test',20000,'usd','pi_test')",
      [id],
    );
    assert.equal(
      (
        await db.query<{ payment_status: string }>(
          "SELECT payment_status FROM orders WHERE id=$1",
          [id],
        )
      ).rows[0].payment_status,
      "refunded",
    );
    // A quote and both notification jobs must commit together.
    await db.query(
      "INSERT INTO quotes(first_name,last_name,email,phone_whatsapp,country,product_model,quantity,shipping_destination) VALUES('A','Customer','a@example.com','12345','US','T2',1,'Test city')",
    );
    count = await db.query<{ count: number }>(
      "SELECT count(*)::int AS count FROM commerce_jobs WHERE dedupe_key LIKE 'quote-%'",
    );
    assert.equal(count.rows[0].count, 2);
    assert.equal(
      (
        await db.query<{ allowed: boolean }>(
          "SELECT commerce_limit('test',1) AS allowed",
        )
      ).rows[0].allowed,
      true,
    );
    assert.equal(
      (
        await db.query<{ allowed: boolean }>(
          "SELECT commerce_limit('test',1) AS allowed",
        )
      ).rows[0].allowed,
      false,
    );
  } finally {
    await db.close();
  }
});
