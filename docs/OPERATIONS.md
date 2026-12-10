# VERDANT storefront operations

## Local preview

```sh
bun install
COMMERCE_DEMO_MODE=true bun run dev
bun run test:commerce
bunx tsc --noEmit
COMMERCE_DEMO_MODE=true bun run build
```

Visit `/en`. Preview mode provides seven illustrative models. It does not simulate successful inquiry submission, payment, email or ERP writes. These require configured services and migrations. Do not deploy a demo-mode build as a live catalog.

## Cloudflare build compatibility

The pinned OpenNext Cloudflare adapter (`1.20.2`) requires Edge Middleware. Keep the entry point at `src/middleware.ts` with the `middleware` export; migrating it to Next.js 16 `proxy.ts` switches the runtime to Node.js and causes `Node.js middleware is not currently supported` during `cf:build`. The Next.js middleware deprecation warning is expected for this supported adapter configuration. Other pages and API handlers retain their Node.js runtime.

```sh
bun run test:middleware
bun run cf:build
bunx wrangler deploy --dry-run
# Publish using the existing deployment workflow:
bun run cf:deploy
```

The installed Wrangler 4.125 CLI requires Node.js 22 or later. `.node-version` selects Node.js 22 for Workers Builds, and `package.json` declares the same minimum. If the dashboard explicitly sets `NODE_VERSION`, keep it at 22 or later. A successful `cf:build` and dry run verify the Cloudflare bundle without publishing it. Before changing the entry point in a future adapter upgrade, repeat these checks and the middleware authorization tests.

References: [Next.js 16 runtime migration guidance](https://nextjs.org/docs/app/guides/upgrading/version-16#middleware-to-proxy), [OpenNext Cloudflare runtime support](https://opennext.js.org/cloudflare#supported-nextjs-features), [Workers Builds runtime version files](https://developers.cloudflare.com/workers/ci-cd/builds/build-image/).

## Database and initial owner

1. Back up with `pg_dump` using the Supabase direct database connection and verify a restore in a separate staging project.
2. Apply `supabase/migrations/001_initial_schema.sql`, then `002_golf_cart_commerce.sql` through the migration runner or SQL editor. Migration 002 runs transactionally and is applied once; historical snapvee tables remain intact.
3. Register and confirm the owner email, then grant the role from the database owner session:

```sql
INSERT INTO public.commerce_roles(user_id,role)
SELECT id,'admin' FROM auth.users WHERE email='owner@your-company.example'
ON CONFLICT(user_id) DO UPDATE SET role='admin';
```

4. Sign out and sign back in to refresh the admin JWT, then open `/admin`. API and page authorization rechecks the database role. Never expose role management to customer clients.
5. Add real models through the product editor. To insert the sample catalog into an empty staging database, explicitly run `COMMERCE_ALLOW_DEMO_SEED=true COMMERCE_ENV_FILE=.env.local bun run seed:commerce`. This inserts only and will fail on collisions instead of overwriting operator edits. Disable `COMMERCE_DEMO_MODE` for database-backed catalog viewing.

## Service settings

- `NEXT_PUBLIC_SITE_URL`: canonical origin used for links and origin checks. Use the actual HTTPS domain in production.
- Supabase: `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_PUBLISHABLE_DEFAULT_KEY` (or `NEXT_PUBLIC_SUPABASE_ANON_KEY`), `SUPABASE_SERVICE_ROLE_KEY`.
- NextAuth: `NEXTAUTH_SECRET`; optional Google/GitHub client credentials. Configure OAuth callback URLs. Supabase email confirmation must be enabled; allow `/en/signin` as a signup email redirect. Configure Supabase's authentication email sender and templates. In the Reset Password template, use `{{ .SiteURL }}/en/reset-password?token_hash={{ .TokenHash }}` and set Site URL to the storefront origin. Reset tokens are verified server side as single-use recovery tokens. The old Redis-based registration/reset endpoints return 410.
- Stripe: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`; register `/api/stripe/webhook` for `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`, `charge.refunded`.
- Resend: `RESEND_API_KEY`, verified `RESEND_FROM_EMAIL`, private `SALES_EMAIL`; optional public `NEXT_PUBLIC_SALES_EMAIL`.
- WhatsApp: `NEXT_PUBLIC_WHATSAPP_NUMBER` including country code. Omitted settings hide the floating contact button.
- Measurement: optional `NEXT_PUBLIC_GA4_ID` and `GOOGLE_SITE_VERIFICATION`. Analytics consent defaults to denied. Product views, cart additions, checkout starts, inquiry conversions and confirmed purchases emit events.
- ERP: see [ERP_INTEGRATION.md](ERP_INTEGRATION.md).
- Worker: a strong `CRON_SECRET`. `vercel.json` configures `/api/cron/commerce` every five minutes; the deployment plan must support that cadence. On other hosts, schedule an authenticated GET with `Authorization: Bearer <CRON_SECRET>`. The worker must keep running for mail and ERP delivery.
- Product media: host approved photographs/videos on HTTPS S3/R2/CDN. Add the exact CDN hostname to `next.config.ts` `images.remotePatterns`. Enter media URLs in `/admin/products`; video is optional and loaded on demand. The storefront accepts references to existing assets; direct file upload is handled by your storage provider.

## Daily operation

**Catalog:** `/admin/products` edits name, SKU, model, category, cents-backed USD price, publication, feature flags, images/video, specs, accessories, use cases, FAQs, warranty and related model IDs. Archive to remove a model while preserving historical orders. A published model appears without a code deployment.

**Inquiries:** `/admin/quotes` shows customer requirements, follow-up status and private notes. “Convert inquiry to payment link” pre-fills the customer and model in `/admin/orders`. The quote becomes converted after payment, not merely after creating a link.

**Payments:** Agree shipping and charges before sending a link. Enter the actual destination, quantity and optional negotiated unit price. A Stripe Checkout URL is created and an email job queued. The link can be copied from the page for a human to share; the application does not send WhatsApp messages. Checkout links expire after 24 hours. Create a replacement link if needed; do not charge an already paid order again. This implementation uses Stripe Checkout URLs rather than reusable Stripe Payment Links. PayPal is reserved through the gateway interface and is not enabled.

**Account:** Signed-in buyers see their linked orders, line items, payment and ERP status, fulfillment, tracking, saved addresses and inquiries. Guest orders are not linked to a later account solely by matching email; they receive mail updates. Quote payment links link to the original signed-in quote owner if present. Address book entries can be added, removed or marked default; destination entry at checkout remains explicit.

**Failures:** `/admin/sync` shows retries, last errors and audit entries. Fix credentials or ERP issues, then queue a retry. Paid orders are never treated as failed just because an ERP push failed. Check dead jobs daily if mail alerts cannot be delivered. Full Stripe refunds update payment status and enqueue an ERP update; partial refunds are reconciled manually.

## Launch checklist and limits

Replace the temporary VERDANT identity, concept illustrations, prices, specifications and draft about/shipping/warranty text with owner-approved content. Add verified company contacts, certification evidence and approved customer testimonials if available. The site intentionally does not invent customer reviews. Obtain approval for applicable policy and business terms before taking real payments. Set up the domain, HTTPS and Search Console in the owner's accounts. Exercise real service integrations in sandbox; local tests do not prove live credentials, deliverability or ERP vendor compatibility. No PageSpeed score is claimed without a deployed audit.

Catalog and product pages have a five-minute revalidation window; admin writes invalidate relevant pages. Only English routes are listed in the sitemap, although locale URL structure remains available. The legacy SaaS pricing route redirects to the catalog; privacy and order terms now use commerce draft copy, new Alipay subscription checkout returns 410, and the old signed Alipay callback remains for historical transactions. Old SaaS source and tables are retained for audit/migration purposes.

For rollback, redeploy the preceding application version while preserving commerce tables and a working Stripe callback for pending payments. Keep a database backup and reconcile payments before schema removal. For scheduled production backups use the provider's managed backup/PITR where available and periodically test restore to an isolated project.

## Verification coverage

`test:commerce` runs the actual migrations on PGlite's PostgreSQL engine with isolated Supabase auth-role fixtures. It checks amount/session mismatches, idempotency, RLS, private quote fields, durable jobs, lease recovery, ERP regressions and signatures. It does not replace staging Supabase Auth, Stripe sandbox, Resend or the actual ERP acceptance test. Browser smoke checks can be repeated with `bun run test:commerce:browser` against a running demo server via `COMMERCE_TEST_URL` (defaults to localhost:3100).

Reference behavior: [Stripe fulfillment](https://docs.stripe.com/checkout/fulfillment), [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security), [Resend idempotency](https://resend.com/changelog/idempotency-keys).
