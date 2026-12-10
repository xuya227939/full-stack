# Golf cart commerce implementation

The existing Next.js 16 application contains apparel fixtures and SaaS subscription payments. This change uses the supplied Next.js/Supabase architecture, with a separately named commerce schema alongside historical snapvee\_\* data. A WordPress replacement would duplicate authentication and infrastructure; extending subscription orders would mix incompatible payment semantics.

## Data flow

Catalog pages read published Supabase products, with explicit local demo mode only when COMMERCE_DEMO_MODE=true or Supabase is absent. Configured database errors never silently become purchasable demo data. Writes require the database; checkout always reads published database prices. A transactional RPC creates orders and line snapshots. Stripe signed callbacks validate session, amount and currency before an atomic paid transition and durable ERP/email outbox insertion. Cron claims jobs with leases, bounded exponential retries and administrator alerts. ERP inbound events use timestamped HMAC and transactional event deduplication.

## Interfaces and scope

/api/quotes, /api/checkout, /api/account/_, /api/admin/_, /api/erp/webhook and /api/cron/commerce are added. /api/stripe/checkout becomes a compatibility alias for cart checkout. Historical Alipay helpers remain isolated; the storefront does not offer legacy subscription payments. /shop and /profile redirect to /golf-carts and /account. The catalog supports seven categories. PayPal is an extension interface, without an enabled implementation. No configurator, multiwarehouse stock or CRM is added.

## Authorization

NextAuth maps verified identities to Supabase auth.users. Server checks scope every customer query by the authenticated UUID. Admin checks query commerce_roles on every operation; JWT role is a preliminary middleware gate. Service keys remain server side. RLS separately restricts direct database access. Role assignment requires SQL by the owner.

## Rollout and rollback

Back up Supabase with pg_dump and verify restore in staging first. Apply 001 then 002, seed catalog with the provided command, assign the initial administrator, configure service credentials and webhook endpoints, then deploy code. Existing tables are not dropped or rewritten. Roll back the application to the previous commit if required, retaining commerce tables and payment webhooks until pending payments have been reconciled. Do not drop commerce data after accepting orders. The 002 migration is tracked and applied once by the Supabase migration runner.

## Verification

Run type checking, production build, core schema/payment/signature tests, and browser smoke checks for catalog filtering, product actions, quote validation, cart, account and admin gates. Live Stripe, Resend and ERP delivery require staging credentials and vendor sandbox verification. Product names, illustrations, prices, specifications and policies are demo editorial content and require owner replacement before launch.
