import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/commerce/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { listProducts } from "@/lib/commerce/catalog";
import {
  ProductEditor,
  QuoteEditor,
  RetryJob,
  PaymentLinkForm,
} from "@/components/commerce/AdminControls";
import { money } from "@/lib/commerce/schema";
export default async function AdminSection({
  params,
  searchParams,
}: {
  params: Promise<{ section: string }>;
  searchParams: Promise<{ quote?: string }>;
}) {
  await requireAdmin();
  const { section } = await params,
    db = createAdminClient();
  if (section === "products") {
    const products = await listProducts(true);
    return (
      <>
        <h1>Product catalog</h1>
        <p>
          Maintain models, media, specifications and publication status. Archive
          a model to remove it from the storefront while preserving order
          history.
        </p>
        <ProductEditor />
        {products.map((p) => (
          <article className="v-admin-card" key={p.id}>
            <h2>{p.name}</h2>
            <p>
              {p.sku} · {p.status} · {money(p.price_cents)}
            </p>
            <ProductEditor product={p} />
          </article>
        ))}
      </>
    );
  }
  if (section === "quotes") {
    const { data, error } = await db
      .from("quotes")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throw error;
    return (
      <>
        <h1>Customer inquiries</h1>
        <p>Most recent 100 inquiries</p>
        {data.length ? (
          data.map((q) => (
            <details className="v-admin-card" key={q.id}>
              <summary>
                {q.quote_no} · {q.first_name} {q.last_name} · {q.status}
              </summary>
              <p>
                {q.email} · {q.phone_whatsapp} · {q.country}
              </p>
              <p>
                {q.company_name} · {q.product_model} × {q.quantity}
              </p>
              <p>{q.shipping_destination}</p>
              <p>{q.additional_requirements}</p>
              <QuoteEditor
                id={q.id}
                status={q.status}
                notes={q.internal_notes}
              />
              <Link
                className="v-inline-link"
                href={`/admin/orders?quote=${q.id}`}
              >
                Convert inquiry to payment link ↗
              </Link>
            </details>
          ))
        ) : (
          <p>No inquiries yet.</p>
        )}
      </>
    );
  }
  if (section === "orders") {
    const { data, error } = await db
      .from("orders")
      .select(
        "id,order_no,customer_email,total_cents,payment_status,fulfillment_status,erp_sync_status,payment_link_url,order_items(product_name,quantity)",
      )
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throw error;
    const products = await listProducts(true),
      { quote: quoteId } = await searchParams;
    let quote;
    if (quoteId && /^[a-f0-9-]{36}$/i.test(quoteId)) {
      const result = await db
        .from("quotes")
        .select(
          "id,email,product_id,quantity,first_name,last_name,phone_whatsapp",
        )
        .eq("id", quoteId)
        .single();
      if (result.error) throw result.error;
      quote = result.data;
    }
    return (
      <>
        <h1>Orders & payment links</h1>
        <PaymentLinkForm products={products} quote={quote} />
        <h2>Recent orders</h2>
        <div className="v-table-wrap">
          <table>
            <thead>
              <tr>
                <th>Order</th>
                <th>Customer</th>
                <th>Total</th>
                <th>Payment</th>
                <th>Fulfillment</th>
                <th>ERP</th>
              </tr>
            </thead>
            <tbody>
              {data.map((o) => (
                <tr key={o.id}>
                  <td>
                    {o.order_no}
                    {o.payment_status === "unpaid" && o.payment_link_url && (
                      <p>
                        <a
                          href={o.payment_link_url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Payment link ↗
                        </a>
                      </p>
                    )}
                  </td>
                  <td>{o.customer_email}</td>
                  <td>{money(o.total_cents)}</td>
                  <td>{o.payment_status}</td>
                  <td>{o.fulfillment_status}</td>
                  <td>{o.erp_sync_status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </>
    );
  }
  if (section === "sync") {
    const [jobs, logs] = await Promise.all([
      db
        .from("commerce_jobs")
        .select("id,kind,status,attempts,last_error,next_retry_at")
        .order("created_at", { ascending: false })
        .limit(100),
      db
        .from("erp_sync_logs")
        .select(
          "id,order_id,direction,event_type,status,http_status,retry_count,created_at",
        )
        .order("created_at", { ascending: false })
        .limit(100),
    ]);
    if (jobs.error || logs.error) throw new Error("Sync history unavailable");
    return (
      <>
        <h1>ERP & delivery jobs</h1>
        <p>
          Pending jobs are picked up by the configured cron worker. Failed jobs
          retry automatically, with a maximum of eight attempts.
        </p>
        {jobs.data?.map((j) => (
          <article className="v-admin-card" key={j.id}>
            <h3>
              {j.kind} · {j.status}
            </h3>
            <p>
              {j.id} · Attempts: {j.attempts}
            </p>
            <p>Next run: {j.next_retry_at}</p>
            {j.last_error && <p className="v-error">{j.last_error}</p>}
            {j.status !== "processing" && <RetryJob id={j.id} />}
          </article>
        ))}
        <h2>ERP audit trail</h2>
        <div className="v-table-wrap">
          <table>
            <thead>
              <tr>
                <th>Order</th>
                <th>Direction</th>
                <th>Event</th>
                <th>Status</th>
                <th>HTTP</th>
              </tr>
            </thead>
            <tbody>
              {logs.data?.map((l) => (
                <tr key={l.id}>
                  <td>{l.order_id}</td>
                  <td>{l.direction}</td>
                  <td>{l.event_type}</td>
                  <td>{l.status}</td>
                  <td>{l.http_status || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </>
    );
  }
  notFound();
}
