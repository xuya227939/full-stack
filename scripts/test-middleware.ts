import { test } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { encode } from "next-auth/jwt";
import { middleware } from "../src/middleware";

process.env.NEXTAUTH_SECRET = "middleware-test-only-secret";
const origin = "http://localhost:3100";
async function request(
  path: string,
  role?: "admin" | "customer",
  secure = false,
) {
  const cookieName = secure
    ? "__Secure-authjs.session-token"
    : "authjs.session-token";
  const token = role
    ? await encode({
        secret: process.env.NEXTAUTH_SECRET!,
        salt: cookieName,
        token: { id: "10000000-0000-4000-8000-000000000001", role },
      })
    : undefined;
  return middleware(
    new NextRequest(`${secure ? "https://store.example.com" : origin}${path}`, {
      headers: token ? { cookie: `${cookieName}=${token}` } : undefined,
    }),
  );
}

test("English root rewrite preserves query parameters", async () => {
  const response = await request("/?campaign=launch");
  assert.equal(
    response.headers.get("x-middleware-rewrite"),
    `${origin}/en?campaign=launch`,
  );
  assert.equal(response.headers.get("x-middleware-request-x-locale"), "en");
});
test("Localized routes pass through with locale request header", async () => {
  const response = await request("/zh/golf-carts");
  assert.equal(response.headers.get("x-middleware-next"), "1");
  assert.equal(response.headers.get("x-middleware-request-x-locale"), "zh");
});
test("Public APIs and assets bypass language rewrites", async () => {
  for (const path of [
    "/api/quotes",
    "/carts/hero.svg",
    "/_next/static/app.js",
  ]) {
    const response = await request(path);
    assert.equal(response.headers.get("x-middleware-next"), "1");
    assert.equal(response.headers.has("x-middleware-rewrite"), false);
  }
});
test("Anonymous and customer users cannot access admin pages or APIs", async () => {
  for (const role of [undefined, "customer"] as const) {
    const page = await request("/admin/products", role);
    const target = new URL(page.headers.get("location")!);
    assert.equal(target.pathname, "/en/signin");
    assert.equal(target.searchParams.get("callbackUrl"), "/admin/products");
    const api = await request("/api/admin/products", role);
    assert.equal(api.status, 403);
  }
});
test("Signed administrators pass the gate with HTTP and secure HTTPS cookies", async () => {
  for (const secure of [false, true])
    for (const path of ["/admin/products", "/api/admin/products"]) {
      const response = await request(path, "admin", secure);
      assert.equal(response.headers.get("x-middleware-next"), "1");
    }
});
