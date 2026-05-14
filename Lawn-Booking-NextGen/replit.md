# NextGen LawCare

A full-stack lawn care booking app for a youth-run business that donates a portion of earnings to local churches and pastors.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)
- Frontend: React + Vite + Tailwind v4 + shadcn/ui + Wouter + TanStack Query

## Where things live

- `lib/api-spec/openapi.yaml` — single source of truth for all API contracts
- `lib/db/src/schema/bookings.ts` — DB schema (services + bookings tables)
- `artifacts/api-server/src/routes/bookings.ts` — all booking endpoints
- `artifacts/api-server/src/lib/email.ts` — nodemailer email helper
- `artifacts/api-server/src/lib/stripe.ts` — Stripe checkout helper
- `artifacts/nextgen-lawcare/src/` — public customer-facing site
- `artifacts/admin/src/` — password-protected admin dashboard

## Architecture decisions

- Contract-first API: OpenAPI spec → Orval codegen → typed hooks + Zod schemas used everywhere
- Body schemas use entity-shaped names (`BookingInput`, `BookingUpdate`) NOT operation-shaped names to avoid Orval TS2308 collision
- Email sent fire-and-forget after booking creation (non-blocking)
- Stripe checkout is an optional feature — falls back gracefully if `STRIPE_SECRET_KEY` not set
- Admin auth is client-side only (sessionStorage), hardcoded credentials: username `Admin`, password `Leeroad26`

## Product

- **Customer site** (`/`): Homepage with services list + booking stats, booking form, confirmation page
- **Admin dashboard** (`/admin/`): Password-protected; shows all bookings with status, stats summary; can update booking status per row
- **Payments**: Cash, Cash App, PayPal, Venmo (pay after service), plus optional Stripe card payments online
- **Email**: Booking confirmation email sent to customer on booking creation (requires `EMAIL_HOST`, `EMAIL_FROM`, `EMAIL_PASS` env vars)

## User preferences

- Youth-run business with a church donation mission — keep messaging authentic and community-focused
- Payment methods: cash + peer-to-peer (Cash App, Venmo, PayPal) are primary; Stripe is an add-on

## Gotchas

- After any OpenAPI spec change, always re-run `pnpm --filter @workspace/api-spec run codegen`
- Body schema names in openapi.yaml must NOT match `<OperationIdPascal>Body` (Orval collision)
- The DB schema uses `text` for `status` and `payment_method` (not enums) for flexibility
- Stripe API version: don't pass explicit `apiVersion` to Stripe constructor — let the package use its bundled default

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
