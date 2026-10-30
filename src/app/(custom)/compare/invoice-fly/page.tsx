// @polsia:user-owned — sourced, indexable PaidQuick versus Invoice Fly comparison.

import type { Metadata } from 'next';
import Link from 'next/link';
import { ComparisonTable } from '@/components/custom/comparison-table';
import { Button } from '@/components/ui/button';
import { isHolidayDealAvailable } from '@/lib/business/pro';
import { getComparisonContent } from '@/lib/comparison/content';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'PaidQuick vs. Invoice Fly: Pricing and Features',
  description:
    'Compare PaidQuick and Invoice Fly pricing, invoice access, automatic reminders, Spanish documents, estimate deposits, payment handling, and expenses.',
  alternates: { canonical: '/compare/invoice-fly' },
  openGraph: {
    title: 'PaidQuick vs. Invoice Fly',
    description:
      'Sourced comparison of pricing, reminders, Spanish documents, estimate deposits, and invoice workflows for PaidQuick and Invoice Fly.',
    url: '/compare/invoice-fly',
    type: 'website',
  },
};

const sources = [
  {
    label: 'Invoice Fly product page, published prices, and automatic reminders',
    href: 'https://invoicefly.com/product/invoice-app/',
  },
  {
    label: 'Invoice Fly estimate and business features, including deposit requests',
    href: 'https://invoicefly.com/product/',
  },
  {
    label: 'Invoice Fly on the Apple App Store',
    href: 'https://apps.apple.com/us/app/invoice-maker-invoice-fly/id1606911248',
  },
  {
    label: 'Invoice Fly on Google Play',
    href: 'https://play.google.com/store/apps/details?id=io.labhouse.invoicesapp',
  },
  { label: 'PaidQuick Pro plans and features', href: '/pro' },
  { label: 'PaidQuick free invoice start', href: '/start' },
] as const;

export default function InvoiceFlyComparisonPage() {
  const content = getComparisonContent(isHolidayDealAvailable());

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

        <aside className="space-y-4 rounded-2xl border border-border bg-muted/30 p-5 text-sm sm:p-6">
          <p className="font-medium leading-6 text-foreground">{content.disclaimer}</p>
          <div className="w-full">
            <h2 className="font-semibold text-foreground">Sources</h2>
            <ul className="mt-2 w-full divide-y divide-border rounded-lg border border-border/70 leading-6">
              {sources.map((source) => (
                <li key={source.href} className="w-full">
                  {source.href.startsWith('/') ? (
                    <Link
                      className="block w-full break-words px-3 py-2.5 text-primary underline-offset-4 hover:bg-muted/60 hover:underline"
                      href={source.href}
                    >
                      {source.label}
                    </Link>
                  ) : (
                    <a
                      className="block w-full break-words px-3 py-2.5 text-primary underline-offset-4 hover:bg-muted/60 hover:underline"
                      href={source.href}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {source.label}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </aside>

        <section className="flex flex-col gap-5 rounded-2xl border border-primary/20 bg-primary/[0.045] p-6 lg:flex-row lg:items-center lg:justify-between lg:p-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-semibold tracking-tight">{content.cta.title}</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground sm:text-base sm:leading-7">
              {content.cta.description}
            </p>
          </div>
          <div className="flex w-full flex-col gap-3 sm:flex-row lg:w-auto lg:shrink-0">
            <Button
              asChild
              size="lg"
              className="h-auto min-h-11 w-full whitespace-normal py-3 text-center sm:w-auto"
            >
              <Link href={content.cta.href}>{content.cta.label}</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="w-full sm:w-auto">
              <Link href="/start">Make a free invoice</Link>
            </Button>
          </div>
        </section>
      </div>
    </main>
  );
}
