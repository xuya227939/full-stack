"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { shippingFields } from "./CheckoutForm";
export function AddressForm() {
  const router = useRouter(),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    const target = e.currentTarget,
      f = new FormData(target);
    try {
      const r = await fetch("/api/account/addresses", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...Object.fromEntries(f),
            is_default: f.get("is_default") === "on",
          }),
        }),
        d = await r.json();
      if (!r.ok) throw new Error(d.error);
      target.reset();
      setMessage("Address saved.");
      router.refresh();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Unable to save");
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="v-form" onSubmit={submit}>
      <h3>Add a delivery address</h3>
      <div className="v-form-grid">
        {shippingFields.map((f) => (
          <label key={f.name}>
            {f.label}
            <input
              name={f.name}
              required={f.required}
              type={f.type || "text"}
              maxLength={f.name === "country" ? 2 : 250}
              minLength={f.name === "country" ? 2 : undefined}
            />
          </label>
        ))}
      </div>
      <label className="v-checkbox">
        <input type="checkbox" name="is_default" />
        Set as default address
      </label>
      <button className="v-button" disabled={busy}>
        Save address
      </button>
      <p role="status">{message}</p>
    </form>
  );
}
export function RemoveAddress({ id }: { id: string }) {
  const router = useRouter(),
    [error, setError] = useState("");
  return (
    <>
      <button
        className="v-text-button"
        onClick={async () => {
          const r = await fetch("/api/account/addresses", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id }),
          });
          if (r.ok) router.refresh();
          else setError("Unable to remove address");
        }}
      >
        Remove address
      </button>
      {error && <p role="alert">{error}</p>}
    </>
  );
}
export function ProfileForm({ name, email }: { name: string; email: string }) {
  const [message, setMessage] = useState("");
  return (
    <form
      className="v-form"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        try {
          const r = await fetch("/api/account/profile", {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ name: f.get("name") }),
            }),
            d = await r.json();
          setMessage(r.ok ? "Profile saved." : d.error);
        } catch {
          setMessage("Unable to save profile.");
        }
      }}
    >
      <label>
        Your name
        <input name="name" defaultValue={name} required maxLength={120} />
      </label>
      <p>{email}</p>
      <button className="v-button">Save profile</button>
      <button
        type="button"
        className="v-text-button"
        onClick={() => signOut({ callbackUrl: "/en" })}
      >
        Sign out
      </button>
      <p role="status">{message}</p>
    </form>
  );
}
