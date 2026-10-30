// @polsia:user-owned — public success surface for confirmed free-invoice delivery.

import type { Metadata } from 'next';
import Link from 'next/link';
import { ProTrialButton } from '@/components/custom/pro-trial-button';
import { getPublicProPricingSummary } from '@/lib/business/pro';
import { seoMetadata } from '@/lib/seo';

export const metadata: Metadata = seoMetadata({
  title: 'Invoice Email Confirmed | PaidQuick',
  description: 'Your PaidQuick invoice email was confirmed and sent.',
  path: '/invoice/confirmation',
  noindex: true,
});

export const dynamic = 'force-dynamic';

export default function InvoiceConfirmationPage() {
  const pricingSummary = getPublicProPricingSummary();

  return (
    <main className="min-h-dvh bg-background px-4 py-16 sm:px-6 lg:py-24">
      <section className="mx-auto max-w-xl rounded-3xl border border-border bg-card p-8 shadow-sm sm:p-10">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">
          PaidQuick / free invoice
        </p>
        <h1 className="mt-4 font-display text-3xl leading-tight tracking-tight text-foreground sm:text-4xl">
          Your PDF was sent.
        </h1>
        <p className="mt-5 text-base leading-7 text-muted-foreground">
          We emailed the invoice PDF to your verified email address.
        </p>
        <p className="mt-4 text-base leading-7 text-foreground">
          Want estimates, deposits and reminders? Try Pro free for 7 days, no card needed.{' '}
          {pricingSummary}
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <ProTrialButton plan="monthly" className="rounded-full px-5 py-3 text-sm font-semibold">
            Start your Pro trial
          </ProTrialButton>
          <Link
            className="rounded-full border border-border px-5 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            href="/invoice"
          >
            Make another invoice
          </Link>
        </div>
      </section>
    </main>
  );
}
