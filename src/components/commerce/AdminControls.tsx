"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  productSchema,
  categoryIds,
  quoteStatuses,
  type Product,
} from "@/lib/commerce/schema";
import { shippingFields } from "./CheckoutForm";
async function send(path: string, body: unknown) {
  const r = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
    d = await r.json();
  if (!r.ok) throw new Error(d.error || "Operation failed");
  return d;
}
export function ProductEditor({ product }: { product?: Product }) {
  const [open, setOpen] = useState(false),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false),
    router = useRouter();
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");
    setBusy(true);
    const f = new FormData(e.currentTarget);
    try {
      const media = JSON.parse(String(f.get("media"))),
        specs = JSON.parse(String(f.get("specs"))),
        faqs = JSON.parse(String(f.get("faqs")));
      const data = productSchema.parse({
        ...Object.fromEntries(f),
        ...(product ? { id: product.id } : {}),
        price_cents: Math.round(Number(f.get("price")) * 100),
        compare_at_price_cents: f.get("compare_price")
          ? Math.round(Number(f.get("compare_price")) * 100)
          : null,
        sort_order: Number(f.get("sort_order")),
        is_featured: f.has("is_featured"),
        is_bestseller: f.has("is_bestseller"),
        is_street_legal: f.has("is_street_legal"),
        media,
        specs,
        faqs,
        highlights: String(f.get("highlights")).split("\n").filter(Boolean),
        accessories: String(f.get("accessories")).split("\n").filter(Boolean),
        use_cases: String(f.get("use_cases")).split("\n").filter(Boolean),
        related_product_ids: String(f.get("related_product_ids"))
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      });
      await send("/api/admin/products", data);
      setMessage("Product saved.");
      router.refresh();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Unable to save");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button
        className="v-button v-button-outline"
        onClick={() => setOpen(!open)}
      >
        {open ? "Close editor" : product ? "Edit product" : "Add a model"}
      </button>
      {open && (
        <form className="v-form v-editor" onSubmit={submit}>
          <div className="v-form-grid">
            {["name", "slug", "sku", "model_code"].map((k) => (
              <label key={k}>
                {k.replaceAll("_", " ")}
                <input
                  name={k}
                  required
                  defaultValue={(product?.[k as keyof Product] as string) || ""}
                />
              </label>
            ))}
            <label>
              Category
              <select name="category" defaultValue={product?.category}>
                {categoryIds.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Publication
              <select name="status" defaultValue={product?.status || "draft"}>
                {["draft", "published", "archived"].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label>
              Price in USD
              <input
                type="number"
                min="1"
                step="0.01"
                name="price"
                defaultValue={product ? product.price_cents / 100 : ""}
                required
              />
            </label>
            <label>
              Compare price in USD
              <input
                type="number"
                min="1"
                step="0.01"
                name="compare_price"
                defaultValue={
                  product?.compare_at_price_cents
                    ? product.compare_at_price_cents / 100
                    : ""
                }
              />
            </label>
            <label>
              Sort order
              <input
                type="number"
                name="sort_order"
                defaultValue={product?.sort_order || 0}
              />
            </label>
          </div>
          {["is_featured", "is_bestseller", "is_street_legal"].map((k) => (
            <label key={k} className="v-checkbox">
              <input
                type="checkbox"
                name={k}
                defaultChecked={!!product?.[k as keyof Product]}
              />
              {k.replaceAll("_", " ")}
            </label>
          ))}
          <label>
            Description
            <textarea name="description" defaultValue={product?.description} />
          </label>
          <label>
            Media (HTTPS image / video URLs)
            <textarea
              name="media"
              defaultValue={JSON.stringify(
                product?.media || {
                  images: ["/carts/4-passenger.svg"],
                  thumbnail: "/carts/4-passenger.svg",
                },
                null,
                2,
              )}
              required
            />
          </label>
          <label>
            Technical specifications (JSON object)
            <textarea
              name="specs"
              defaultValue={JSON.stringify(product?.specs || {}, null, 2)}
            />
          </label>
          {["highlights", "accessories", "use_cases"].map((k) => (
            <label key={k}>
              {k.replaceAll("_", " ")} (one per line)
              <textarea
                name={k}
                defaultValue={(
                  (product?.[k as keyof Product] as string[]) || []
                ).join("\n")}
              />
            </label>
          ))}
          <label>
            Warranty summary
            <textarea
              name="warranty_summary"
              defaultValue={product?.warranty_summary}
            />
          </label>
          <label>
            FAQs (question / answer array)
            <textarea
              name="faqs"
              defaultValue={JSON.stringify(product?.faqs || [], null, 2)}
            />
          </label>
          <label>
            Related product IDs (comma separated)
            <input
              name="related_product_ids"
              defaultValue={product?.related_product_ids.join(",")}
            />
          </label>
          <button className="v-button" disabled={busy}>
            Save model
          </button>
          <p role="status">{message}</p>
        </form>
      )}
    </>
  );
}
export function QuoteEditor({
  id,
  status,
  notes,
}: {
  id: string;
  status: string;
  notes: string;
}) {
  const router = useRouter(),
    [message, setMessage] = useState("");
  return (
    <form
      className="v-form"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        try {
          await send("/api/admin/quotes", {
            id,
            status: f.get("status"),
            internal_notes: f.get("notes"),
          });
          setMessage("Inquiry updated.");
          router.refresh();
        } catch (e) {
          setMessage(String(e));
        }
      }}
    >
      <label>
        Follow-up status
        <select name="status" defaultValue={status}>
          {quoteStatuses.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      <label>
        Internal notes
        <textarea name="notes" defaultValue={notes} maxLength={10000} />
      </label>
      <button className="v-button">Save follow-up</button>
      <p role="status">{message}</p>
    </form>
  );
}
export function RetryJob({ id }: { id: string }) {
  const [message, setMessage] = useState(""),
    router = useRouter();
  return (
    <>
      <button
        className="v-button v-button-outline"
        onClick={async () => {
          try {
            await send("/api/admin/retry", { id });
            setMessage("Queued for the next worker run.");
            router.refresh();
          } catch (e) {
            setMessage(String(e));
          }
        }}
      >
        Queue retry
      </button>
      <p role="status">{message}</p>
    </>
  );
}
export function PaymentLinkForm({
  products,
  quote,
}: {
  products: Product[];
  quote?: Record<string, string | number | null>;
}) {
  const [message, setMessage] = useState(""),
    [url, setUrl] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <form
      className="v-form v-editor"
      onSubmit={async (e) => {
        e.preventDefault();
        setMessage("");
        setUrl("");
        setBusy(true);
        const f = new FormData(e.currentTarget);
        try {
          const price = f.get("price");
          const result = await send("/api/admin/orders/payment-link", {
            email: f.get("email"),
            quote_id: quote?.id || null,
            items: [{ sku: f.get("sku"), quantity: Number(f.get("quantity")) }],
            ...(price
              ? {
                  unit_prices: {
                    [String(f.get("sku"))]: Math.round(Number(price) * 100),
                  },
                }
              : {}),
            shipping_address: Object.fromEntries(
              shippingFields.map((k) => [k.name, f.get(k.name)]),
            ),
          });
          setUrl(result.url);
          setMessage(
            `Order ${result.order_no} created. Email queued; link expires in 24 hours.`,
          );
        } catch (e) {
          setMessage(e instanceof Error ? e.message : "Unable to create link");
        } finally {
          setBusy(false);
        }
      }}
    >
      <h2>Create a payment link</h2>
      <div className="v-form-grid">
        <label>
          Customer email
          <input
            name="email"
            type="email"
            required
            defaultValue={String(quote?.email || "")}
          />
        </label>
        <label>
          Model
          <select
            name="sku"
            defaultValue={products.find((p) => p.id === quote?.product_id)?.sku}
          >
            {products
              .filter((p) => p.status === "published")
              .map((p) => (
                <option key={p.id} value={p.sku}>
                  {p.name} · {p.sku}
                </option>
              ))}
          </select>
        </label>
        <label>
          Quantity
          <input
            type="number"
            name="quantity"
            min="1"
            max="100"
            required
            defaultValue={Number(quote?.quantity || 1)}
          />
        </label>
        <label>
          Agreed unit price in USD (optional)
          <input type="number" name="price" min="1" step=".01" />
        </label>
        {shippingFields.map((f) => (
          <label key={f.name}>
            {f.label}
            <input
              name={f.name}
              required={f.required}
              type={f.type || "text"}
              maxLength={f.name === "country" ? 2 : 250}
              defaultValue={
                f.name === "recipient_name"
                  ? `${quote?.first_name || ""} ${quote?.last_name || ""}`.trim()
                  : f.name === "phone"
                    ? String(quote?.phone_whatsapp || "")
                    : undefined
              }
            />
          </label>
        ))}
      </div>
      <p>
        Confirm all freight, taxes, duties and agreed terms with the customer
        before creating this product payment link.
      </p>
      <button className="v-button" disabled={busy}>
        {busy ? "Creating…" : "Generate secure payment link"}
      </button>
      <p role="status">{message}</p>
      {url && (
        <a
          className="v-inline-link"
          href={url}
          target="_blank"
          rel="noopener noreferrer"
        >
          Open payment link ↗
        </a>
      )}
    </form>
  );
}
