# PaidQuick

Invoicing and estimates for small service businesses — paidquickapp.com.

Next.js 16 (App Router) · React 19 · Prisma 6 · PostgreSQL 16 · better-auth.

## Hosting

| Piece | Service |
| --- | --- |
| Web app + scheduled jobs | DigitalOcean App Platform (`.do/app.yaml`) |
| Database | DigitalOcean Managed PostgreSQL 16 |
| Receipt photos | DigitalOcean Spaces (`SPACES_*`) |
| Email | Resend (`RESEND_API_KEY`, `EMAIL_FROM`) |
| Payments | Stripe, owner's own account (`STRIPE_SECRET_KEY`) |

Every push to `main` redeploys automatically.

Environment variables are documented in `.env.example`. Secrets are set in the
DigitalOcean dashboard only.

## Scheduled jobs

`jobs/run-scheduled.mjs` is the single entry point:

- `frequent` (every 15 min): reconcile Stripe checkout payments.
- `hourly`: invoice reminders, recurring invoices, guest-invoice follow-ups,
  Pro trial and prepaid-year reminder emails.

The `.mjs` tasks call protected `/api/internal/*` routes with `CRON_SECRET`.

## Payments

`src/lib/stripe-billing/client.ts` talks to the Stripe API directly. Checkout
amounts are computed on the server; payment completion is confirmed by
retrieving the Checkout Session and by polling Stripe's event log, so no
webhook is required.

## Local development

```bash
npm install
cp .env.example .env.local   # fill in values
npm run dev
```

Checks: `npm run typecheck`, `npm run lint`, `npm run test`.

On start-up the server runs `prisma db push --skip-generate`, which stops
rather than drop data if a schema change would lose rows.
