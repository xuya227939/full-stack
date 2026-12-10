import puppeteer from "puppeteer";
import { existsSync } from "node:fs";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
const base = process.env.COMMERCE_TEST_URL || "http://localhost:3100";
const browser = await puppeteer.launch({
  headless: true,
  executablePath:
    process.env.PUPPETEER_EXECUTABLE_PATH ||
    (existsSync("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")
      ? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
      : undefined),
  args: ["--no-sandbox"],
});
const page = await browser.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
await page.setViewport({ width: 1440, height: 1000, deviceScaleFactor: 1 });
const output = "/tmp/full-stack-previews";
await mkdir(output, { recursive: true });
try {
  await page.goto(`${base}/en`, { waitUntil: "load" });
  assert.match(await page.title(), /VERDANT/);
  assert.equal(
    await page.$eval("h1", (e) => e.textContent.includes("long way")),
    true,
  );
  await page.screenshot({ path: `${output}/home-desktop.png`, fullPage: true });
  await page.goto(`${base}/en/golf-carts?category=4-passenger`, {
    waitUntil: "load",
  });
  assert.equal((await page.$$(".v-product-card")).length, 1);
  await page.goto(`${base}/en/golf-carts?q=not-a-model`, {
    waitUntil: "load",
  });
  assert.match(
    await page.$eval("main", (e) => e.textContent),
    /No models found/,
  );
  await page.goto(`${base}/en/product/coast-4`, { waitUntil: "load" });
  assert.match(await page.$eval("h1", (e) => e.textContent), /The Coast/);
  await page.click(".v-thumbnails button:nth-child(2)");
  assert.equal(
    await page.$eval(".v-thumbnails button:nth-child(2)", (e) =>
      e.getAttribute("aria-pressed"),
    ),
    "true",
  );
  await page.click(".v-product-actions .v-text-button");
  await page.waitForSelector('[role="dialog"]');
  assert.equal(
    await page.$eval("input[name=product_model]", (e) => e.value),
    "C4",
  );
  await page.keyboard.press("Escape");
  await page.waitForSelector('[role="dialog"]', { hidden: true });
  await page.click(".v-product-actions button:nth-child(2)");
  await page.waitForSelector('[role="dialog"]');
  assert.match(
    await page.$eval('[role="dialog"]', (e) => e.textContent),
    /The Coast/,
  );
  await page.keyboard.press("Escape");
  await page.waitForSelector('[role="dialog"]', { hidden: true });
  await page.goto(`${base}/en/cart`, { waitUntil: "load" });
  assert.match(await page.$eval("main", (e) => e.textContent), /The Coast/);
  await page.$eval(".v-cart-items input", (e) => {
    const setter = Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    ).set;
    setter.call(e, "2");
    e.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await page.waitForFunction(() =>
    document.querySelector(".v-total").textContent.includes("18,998"),
  );
  // Single-product Buy Now preserves the other items in the saved cart.
  await page.goto(`${base}/en/product/fairway-2`, {
    waitUntil: "load",
  });
  await page.click(".v-product-actions button:first-child");
  await page.waitForFunction(() => location.pathname.endsWith("/checkout"));
  await page.waitForSelector(".v-order-summary");
  assert.match(
    await page.$eval(".v-order-summary", (e) => e.textContent),
    /The Fairway/,
  );
  assert.doesNotMatch(
    await page.$eval(".v-order-summary", (e) => e.textContent),
    /The Coast/,
  );
  await page.goto(`${base}/en/cart`, { waitUntil: "load" });
  assert.match(await page.$eval("main", (e) => e.textContent), /The Coast/);
  // Intercept only the inquiry submission so no external storage or mail is touched.
  let quoteBody;
  await page.setRequestInterception(true);
  page.on("request", (r) => {
    if (r.url() === `${base}/api/quotes` && r.method() === "POST") {
      quoteBody = JSON.parse(r.postData());
      r.respond({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({ quote_no: "QT-BROWSER-TEST" }),
      });
    } else r.continue();
  });
  await page.goto(`${base}/en/contact`, { waitUntil: "load" });
  for (const [n, v] of Object.entries({
    first_name: "Alex",
    last_name: "Green",
    email: "alex@example.com",
    phone_whatsapp: "+15550000000",
    country: "United States",
    product_model: "C4",
    shipping_destination: "Irvine, CA, United States",
    additional_requirements: "Fleet inquiry test",
  }))
    await page.type(`[name=${n}]`, v);
  await page.click(".v-form button[type=submit], .v-form .v-button");
  await page.waitForFunction(() =>
    document.body.textContent.includes("QT-BROWSER-TEST"),
  );
  assert.equal(quoteBody.product_model, "C4");
  assert.equal(quoteBody.quantity, 1);
  await page.goto(`${base}/admin`, { waitUntil: "load" });
  assert.match(page.url(), /\/en\/signin/);
  const protectedResponse = await page.evaluate(async () => {
    const r = await fetch("/api/admin/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
    return r.status;
  });
  assert.equal(protectedResponse, 403);
  const invalidCheckout = await page.evaluate(async () => {
    const r = await fetch("/api/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: '{"items":[]}',
    });
    return r.status;
  });
  assert.equal(invalidCheckout, 400);
  const badWebhook = await page.evaluate(async () => {
    const r = await fetch("/api/stripe/webhook", {
      method: "POST",
      body: "{}",
    });
    return r.status;
  });
  assert.ok([400, 503].includes(badWebhook));
  const badCron = await page.evaluate(async () => {
    const r = await fetch("/api/cron/commerce");
    return r.status;
  });
  assert.equal(badCron, 401);
  for (const path of [
    "/en",
    "/en/golf-carts",
    "/en/product/coast-4",
    "/en/contact",
    "/en/cart",
    "/en/checkout",
    "/en/forgot-password",
    "/en/reset-password",
  ]) {
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
    await page.goto(`${base}${path}`, { waitUntil: "load" });
    const sizes = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      viewport: innerWidth,
    }));
    assert.ok(
      sizes.scroll <= sizes.viewport + 1,
      `Mobile overflow at ${path}: ${JSON.stringify(sizes)}`,
    );
    if (path === "/en")
      await page.screenshot({
        path: `${output}/home-mobile.png`,
        fullPage: true,
      });
  }
  assert.deepEqual(errors, []);
  console.log(
    "Passed browser smoke: desktop/mobile, filters, gallery, quote prefill/submission, persistent cart, Buy Now, admin gate and invalid API requests.",
  );
  console.log(`Previews: ${output}`);
} finally {
  await browser.close();
}
