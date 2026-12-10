"use client";
import { useState } from "react";
import Link from "next/link";
export default function PasswordReset({ token }: { token?: string }) {
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [done, setDone] = useState(false);
  return (
    <>
      <form
        className="v-form"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setMessage("");
          const f = new FormData(e.currentTarget);
          try {
            const r = await fetch("/api/account/reset-password", {
                method: token ? "PATCH" : "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(
                  token
                    ? { token_hash: token, password: f.get("password") }
                    : { email: f.get("email") },
                ),
              }),
              d = await r.json();
            if (!r.ok) throw new Error(d.error);
            setDone(true);
            setMessage(
              token
                ? "Your password has been updated. You can now sign in."
                : "If an account exists for this email, we’ll send a password reset link.",
            );
          } catch (e) {
            setMessage(
              e instanceof Error ? e.message : "Unable to reset password",
            );
          } finally {
            setBusy(false);
          }
        }}
      >
        {token ? (
          <label>
            New password
            <input
              name="password"
              type="password"
              minLength={10}
              maxLength={128}
              required
              autoComplete="new-password"
            />
          </label>
        ) : (
          <label>
            Your email
            <input
              name="email"
              type="email"
              required
              maxLength={254}
              autoComplete="email"
            />
          </label>
        )}
        <button className="v-button" disabled={busy || done}>
          {busy
            ? "Please wait…"
            : token
              ? "Save new password"
              : "Send reset link"}
        </button>
        <p role="status">{message}</p>
      </form>
      <Link className="v-text-button" href="/en/signin">
        Back to sign in
      </Link>
    </>
  );
}
