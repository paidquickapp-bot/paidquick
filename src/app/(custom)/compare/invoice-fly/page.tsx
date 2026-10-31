// @polsia:user-owned — sourced, indexable PaidQuick versus Invoice Fly comparison.

import type { Metadata } from 'next';
import Link from 'next/link';
import { ComparisonSources } from '@/components/custom/comparison-sources';
import { ComparisonTable } from '@/components/custom/comparison-table';
import { Button } from '@/components/ui/button';
import { getInvoiceFlyComparisonContent, invoiceFlySources } from '@/lib/comparison/content';
import { seoMetadata } from '@/lib/seo';

export const metadata: Metadata = seoMetadata({
  title: 'PaidQuick vs. Invoice Fly: $5/month vs. $8.99/week',
  description:
    'Compare PaidQuick and Invoice Fly: PaidQuick Pro is $5/month or $39/year with free unlimited invoices and a no-card trial; Invoice Fly is $8.99/week or $98.99/year. Prices checked Oct 30, 2026.',
  path: '/compare/invoice-fly',
});

export default function InvoiceFlyComparisonPage() {
  const content = getInvoiceFlyComparisonContent();

  return (
    <main className="relative isolate overflow-x-clip">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-12 sm:gap-12 sm:px-6 sm:py-20">
        <header className="flex max-w-3xl flex-col items-start gap-5">
          <p className="rounded-full border border-primary/25 bg-primary/5 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            {content.eyebrow}
          </p>
          <h1 className="max-w-3xl font-display text-4xl font-semibold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
            {content.title}
          </h1>
          <p className="max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
            {content.intro}
          </p>
          <p className="text-sm font-semibold text-foreground">
            Prices checked {content.lastReviewed}
          </p>
        </header>

        <ComparisonTable content={content} />

        <ComparisonSources disclaimer={content.disclaimer} sources={invoiceFlySources} />

        <p className="text-sm text-muted-foreground">
          See more apps:{' '}
          <Link
            href="/compare"
            className="font-semibold text-primary underline-offset-4 hover:underline"
          >
            PaidQuick vs. the top 5 invoicing apps
          </Link>
        </p>

        <section className="flex flex-col gap-5 rounded-2xl border border-primary/20 bg-primary/[0.045] p-6 lg:flex-row lg:items-center lg:justify-between lg:p-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-semibold tracking-tight">{content.cta.title}</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground sm:text-base sm:leading-7">
              {content.cta.description}
            </p>
          </div>
          <div className="flex w-full flex-col gap-3 sm:flex-row lg:w-auto lg:shrink-0">
            <Button asChild size="lg" className="w-full sm:w-auto">
              <Link href="/invoice">Make a free invoice</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="w-full sm:w-auto">
              <Link href={content.cta.href}>{content.cta.label}</Link>
            </Button>
          </div>
        </section>
      </div>
    </main>
  );
}
