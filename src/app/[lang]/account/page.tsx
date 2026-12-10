import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import ShopLayout from "@/components/shop/ShopLayout";
import {
  AddressForm,
  RemoveAddress,
  ProfileForm,
} from "@/components/commerce/AccountForms";
import { money } from "@/lib/commerce/schema";
export const metadata = {
  title: "My account | VERDANT",
  robots: { index: false, follow: false },
};
export default async function Account() {
  const session = await auth();
  if (!session?.user?.id) redirect("/en/signin?callbackUrl=%2Fen%2Faccount");
  const db = createAdminClient(),
    id = session.user.id;
  const [orders, quotes, addresses, identity] = await Promise.all([
    db
      .from("orders")
      .select(
        "id,order_no,payment_status,total_cents,fulfillment_status,erp_status,tracking_carrier,tracking_number,created_at,order_items(product_name,quantity,unit_price_cents)",
      )
      .eq("user_id", id)
      .order("created_at", { ascending: false })
      .limit(100),
    db
      .from("quotes")
      .select("id,quote_no,product_model,quantity,status,created_at")
      .eq("user_id", id)
      .order("created_at", { ascending: false })
      .limit(100),
    db
      .from("customer_addresses")
      .select("*")
      .eq("user_id", id)
      .order("is_default", { ascending: false }),
    db.auth.admin.getUserById(id),
  ]);
  if (orders.error || quotes.error || addresses.error || identity.error)
    throw new Error("Account data is unavailable");
  return (
    <ShopLayout>
      <section className="v-section">
        <span className="v-eyebrow">WELCOME BACK</span>
        <h1>
          Your journeys,
          <br />
          <em>all in one place.</em>
        </h1>
        <nav className="v-account-nav" aria-label="Account sections">
          <a href="#orders">Orders</a>
          <a href="#quotes">Inquiries</a>
          <a href="#addresses">Addresses</a>
          <a href="#profile">Profile</a>
        </nav>
        <section id="orders" className="v-account-section">
          <h2>Your orders</h2>
          {orders.data?.length ? (
            orders.data.map((o) => (
              <details key={o.id} className="v-account-order">
                <summary>
                  <span>{o.order_no}</span>
                  <span>
                    {o.payment_status} · {o.fulfillment_status}
                  </span>
                  <b>{money(o.total_cents)}</b>
                </summary>
                <div>
                  <p>{new Date(o.created_at).toLocaleDateString("en-US")}</p>
                  {o.order_items.map((i, index) => (
                    <p key={index}>
                      {i.product_name} × {i.quantity} ·{" "}
                      {money(i.unit_price_cents * i.quantity)}
                    </p>
                  ))}
                  <p>ERP processing: {o.erp_status || "Awaiting update"}</p>
                  <p>
                    Carrier: {o.tracking_carrier || "Not yet assigned"}
                    <br />
                    Tracking: {o.tracking_number || "Available after dispatch"}
                  </p>
                </div>
              </details>
            ))
          ) : (
            <p>
              No orders yet. Orders placed while signed in will appear here.
            </p>
          )}
        </section>
        <section id="quotes" className="v-account-section">
          <h2>Your inquiries</h2>
          {quotes.data?.length ? (
            <div className="v-table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Reference</th>
                    <th>Model</th>
                    <th>Quantity</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {quotes.data.map((q) => (
                    <tr key={q.id}>
                      <td>{q.quote_no}</td>
                      <td>{q.product_model}</td>
                      <td>{q.quantity}</td>
                      <td>{q.status.replaceAll("_", " ")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p>No inquiries yet. Signed-in inquiries will appear here.</p>
          )}
        </section>
        <section id="addresses" className="v-account-section">
          <h2>Delivery addresses</h2>
          <div className="v-address-grid">
            {addresses.data?.map((a) => (
              <article key={a.id}>
                <h3>
                  {a.recipient_name}
                  {a.is_default ? " · Default" : ""}
                </h3>
                <p>
                  {a.address_line1}
                  <br />
                  {a.address_line2} {a.city}, {a.state} {a.postal_code}
                  <br />
                  {a.country} · {a.phone}
                </p>
                <RemoveAddress id={a.id} />
              </article>
            ))}
          </div>
          <AddressForm />
        </section>
        <section id="profile" className="v-account-section v-narrow">
          <h2>Your profile</h2>
          <ProfileForm
            name={
              identity.data.user.user_metadata?.username ||
              session.user.name ||
              ""
            }
            email={session.user.email || ""}
          />
        </section>
      </section>
    </ShopLayout>
  );
}
