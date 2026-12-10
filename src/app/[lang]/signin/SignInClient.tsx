"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { signIn, getProviders } from "next-auth/react";
import { useSearchParams } from "next/navigation";
export default function SignInClient() {
  const search = useSearchParams(),
    [signup, setSignup] = useState(false),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [providers, setProviders] = useState<string[]>([]);
  const requested = search.get("callbackUrl") || "/en/account",
    callbackUrl =
      requested.startsWith("/") && !requested.startsWith("//")
        ? requested
        : "/en/account";
  useEffect(() => {
    getProviders().then((p) =>
      setProviders(Object.keys(p || {}).filter((p) => p !== "credentials")),
    );
    if (search.get("error"))
      setMessage(
        "We couldn’t sign you in. Please check your details and try again.",
      );
  }, [search]);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");
    setBusy(true);
    const f = new FormData(e.currentTarget);
    try {
      if (signup) {
        const r = await fetch("/api/account/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(Object.fromEntries(f)),
          }),
          d = await r.json();
        if (!r.ok) throw new Error(d.error);
        setMessage(
          "Please check your email to confirm your account, then return here to sign in.",
        );
      } else {
        const result = await signIn("credentials", {
          email: f.get("email"),
          password: f.get("password"),
          redirect: false,
          callbackUrl,
        });
        if (result?.error)
          throw new Error(
            "Check your email and password. Make sure your email has been confirmed.",
          );
        window.location.assign(callbackUrl);
      }
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Sign-in is unavailable");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <form className="v-form" onSubmit={submit}>
        {signup && (
          <label>
            Your name
            <input name="name" required maxLength={120} />
          </label>
        )}
        <label>
          Email
          <input
            name="email"
            required
            type="email"
            autoComplete="email"
            maxLength={254}
          />
        </label>
        <label>
          Password
          <input
            name="password"
            required
            type="password"
            minLength={signup ? 10 : 1}
            maxLength={128}
            autoComplete={signup ? "new-password" : "current-password"}
          />
        </label>
        <button className="v-button" disabled={busy}>
          {busy ? "Please wait…" : signup ? "Create account" : "Sign in"}
        </button>
        {message && (
          <p role="status" className="v-error">
            {message}
          </p>
        )}
      </form>
      <button
        className="v-text-button"
        onClick={() => {
          setSignup(!signup);
          setMessage("");
        }}
      >
        {signup
          ? "Already have an account? Sign in"
          : "New here? Create an account"}
      </button>
      {!signup && (
        <p>
          <Link className="v-text-button" href="/en/forgot-password">
            Forgot your password?
          </Link>
        </p>
      )}
      {providers.map((p) => (
        <p key={p}>
          <button
            className="v-button v-button-outline"
            onClick={() => signIn(p, { callbackUrl })}
          >
            Continue with {p[0].toUpperCase() + p.slice(1)}
          </button>
        </p>
      ))}
    </>
  );
}
