# Landing assets

The starter ships no web font. Load the brand's families with `npm run font:add` (see AGENTS.md "Fonts").

- `placeholder.svg`: original neutral image placeholder. Replace it with the business's imagery during onboarding.

## PaidQuick homepage product captures

These focused local crops are derived from the genuine captures already shipped in this app. Their
dimensions are chosen at or above 2x the intended desktop treatment size where the source frame is
landscape.

- `paidquick-invoice-hero-crop.png` — 1216×800; full-width crop of the invoice generator showing the finished `INVOICE`, total, and form fields; used by the hero and workflow stages 1–2.
- `paidquick-hosted-invoice-pay-now-crop.png` — 750×556; landscape crop showing the Stripe, PayPal, Venmo, and Cash App destinations; used by the hosted-invoice desktop frame, the Demo tab, and workflow stage 3.
- `paidquick-hosted-invoice-phone-crop.png` — 750×1050; focused upper portion of the same genuine hosted-invoice capture for the enlarged phone treatment.
- `paidquick-dashboard-crop.png` — 1120×700; focused landscape crop showing the Money Owed summary cards and the first invoice row; used by the Money Owed tab and workflow stage 4.
- `paidquick-estimate-workspace-sent-clean.png` and `paidquick-estimate-review-clean-final.png` — clean crops of the genuine estimate workflow captures, with the development badge removed before homepage use.
- `paidquick-budget-income.png`, `paidquick-budget-bill.png`, and `paidquick-budget-totals.png` — captures of the genuine public Budget Planner UI with sample-only Client project ($1,500) and Rent ($500) data, including the resulting monthly totals.

The company-uploaded phone-evidence URL was inspected, but it is a desktop homepage capture rather
than a Pay Now phone capture, so the phone treatment uses the genuine local hosted-invoice source
instead of presenting unrelated evidence as a phone screenshot.

## Invoice template samples (`public/assets/invoices/`)

Stored under `public/assets/` because `next.config.ts` only allows `next/image` optimization for
`/assets/**`.

WebP conversions (935×1210, quality 80, metadata stripped) of real PDFs rendered by PaidQuick's own
invoice renderer with sample data ("Green Lawn Care LLC" / "Maria Lopez"): `invoice-classic.webp`
(Classic template with a Pro logo), `invoice-modern.webp`, `invoice-minimal.webp`, `invoice-bold.webp`,
`invoice-contractor.webp`, and `invoice-bold-es.webp` (Bold template, Spanish). Used by the homepage
hero, the template gallery, and the `/es` hero.
