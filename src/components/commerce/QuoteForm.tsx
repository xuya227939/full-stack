"use client";
import { useState } from "react";
import { useSession } from "next-auth/react";
import { quoteSchema, type Product } from "@/lib/commerce/schema";
import { track } from "./analytics";
export default function QuoteForm({ product }: { product?: Product }) {
  const { data: session } = useSession();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [reference, setReference] = useState("");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const form = new FormData(e.currentTarget);
    const parsed = quoteSchema.safeParse({
      ...Object.fromEntries(form),
      quantity: Number(form.get("quantity")),
      ...(product ? { product_id: product.id } : {}),
    });
    if (!parsed.success) {
      setError(
        parsed.error.issues
          .map((i) => `${i.path.join(" ")}: ${i.message}`)
          .join(". "),
      );
      return;
    }
    setBusy(true);
    try {
      const response = await fetch("/api/quotes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setReference(data.quote_no);
      track("generate_lead", {
        currency: "USD",
        product_model: parsed.data.product_model,
      });
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Unable to submit. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  if (reference)
    return (
      <div className="v-success" role="status">
        <span className="v-eyebrow">Your journey starts here</span>
        <h2>Thank you. We’re on it.</h2>
        <p>
          Your inquiry reference is <b>{reference}</b>. Our team will reply to
          your email with the next steps.
        </p>
      </div>
    );
  return (
    <form className="v-form" onSubmit={submit}>
      <div className="v-form-grid">
        {[
          { n: "first_name", l: "First name", req: true },
          { n: "last_name", l: "Last name", req: true },
          { n: "email", l: "Email", type: "email", req: true },
          {
            n: "phone_whatsapp",
            l: "Phone / WhatsApp",
            type: "tel",
            req: true,
          },
          { n: "country", l: "Country", req: true },
          { n: "company_name", l: "Company (optional)" },
          { n: "product_model", l: "Interested model", req: true },
          { n: "quantity", l: "Quantity", type: "number", req: true },
        ].map((f) => (
          <label key={f.n}>
            {f.l}
            <input
              name={f.n}
              type={f.type || "text"}
              required={f.req}
              maxLength={f.n === "email" ? 254 : 160}
              min={f.type === "number" ? 1 : undefined}
              max={f.type === "number" ? 100 : undefined}
              defaultValue={
                f.n === "quantity"
                  ? 1
                  : f.n === "product_model"
                    ? product?.model_code
                    : f.n === "email"
                      ? session?.user.email || ""
                      : undefined
              }
              readOnly={f.n === "product_model" && !!product}
            />
          </label>
        ))}
      </div>
      <label>
        Shipping destination
        <textarea
          name="shipping_destination"
          required
          minLength={5}
          maxLength={600}
          placeholder="City, state / region, postal code and country"
        />
      </label>
      <label>
        Additional requirements (optional)
        <textarea
          name="additional_requirements"
          maxLength={4000}
          placeholder="Tell us about your plans, fleet size or delivery timing."
        />
      </label>
      <div className="v-honeypot" aria-hidden="true">
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <p className="v-muted">
        We use these details to respond to your inquiry and prepare your quote.
      </p>
      {error && (
        <p role="alert" className="v-error">
          {error}
        </p>
      )}
      <button className="v-button" disabled={busy}>
        {busy ? "Sending your inquiry…" : "Request your quote ↗"}
      </button>
    </form>
  );
}
