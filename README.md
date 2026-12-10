# VERDANT · Electric golf cart commerce

Next.js 16 + React 19 storefront with Supabase catalog, inquiries, customer accounts, Stripe vehicle checkout, a protected operations console and a durable ERP/email outbox.

```sh
bun install
COMMERCE_DEMO_MODE=true bun run dev
```

Open `/en` for the seven-category preview. Configure services and apply the SQL migrations for real commerce writes. `/admin` requires a database-assigned administrator role.

- [Setup and operations](docs/OPERATIONS.md)
- [ERP contract](docs/ERP_INTEGRATION.md)
- [Implementation and rollout](docs/COMMERCE_IMPLEMENTATION.md)

```sh
bun run test:commerce
bunx tsc --noEmit
COMMERCE_DEMO_MODE=true bun run build
```

Brand, model illustrations, prices, specifications and policies are sample content awaiting approved business materials. Preview mode does not fake successful payments or inquiry submissions.
