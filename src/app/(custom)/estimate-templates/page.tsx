// Directory of PaidQuick trade estimate templates.

import type { Metadata } from 'next';
import Link from 'next/link';
import { BreadcrumbJsonLd } from '@/components/custom/seo/structured-data';
import {
  estimateTemplatePages,
  estimateTemplateSlugs,
} from '@/lib/business/estimate-template-pages';
import { seoMetadata } from '@/lib/seo';

const pageTitle = 'Free Estimate Templates by Trade | PaidQuick';
const pageDescription =
  'Browse estimate templates for service businesses, with trade-specific line items, scope notes, and deposits you can send from PaidQuick.';

export const metadata: Metadata = seoMetadata({
  title: pageTitle,
  description: pageDescription,
  path: '/estimate-templates',
});

export default function EstimateTemplatesPage() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <BreadcrumbJsonLd
        items={[
          { name: 'Home', path: '/' },
          { name: 'Estimate templates', path: '/estimate-templates' },
        ]}
      />
      <section className="border-b border-border bg-secondary/45">
        <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-20">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
            PaidQuick / estimate templates
          </p>
          <h1 className="mt-5 max-w-4xl font-display text-4xl leading-[1.04] tracking-tight sm:text-6xl">
            A clear estimate starting point for the work you quote.
          </h1>
          <p className="mt-6 max-w-3xl text-lg leading-8 text-muted-foreground sm:text-xl">
            Choose a trade template to see the scope, example line items, and deposit terms you can
            adapt before you send a quote.
          </p>
          <Link
            href="/pro"
            className="mt-8 inline-flex min-h-12 items-center rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            Send estimates with PaidQuick Pro
          </Link>
        </div>
      </section>
      <section
        className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16"
        aria-labelledby="trade-list"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
              Templates by trade
            </p>
            <h2 id="trade-list" className="mt-3 font-display text-3xl tracking-tight sm:text-4xl">
              Pick a starting point
            </h2>
          </div>
          <p className="max-w-xl text-sm leading-6 text-muted-foreground">
            Example prices and terms are samples, not quotes. Replace them with your scope and the
            prices you agreed with your customer.
          </p>
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {estimateTemplateSlugs.map((slug) => {
            const page = estimateTemplatePages[slug];
            return (
              <Link
                key={slug}
                href={`/estimate-template/${slug}`}
                className="group rounded-3xl border border-border bg-card p-6 shadow-sm transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4"
              >
                <span className="text-xs font-bold uppercase tracking-[0.15em] text-primary">
                  Trade template
                </span>
                <h3 className="mt-3 font-display text-2xl tracking-tight text-card-foreground group-hover:text-primary">
                  {page.trade}
                </h3>
                <p className="mt-3 text-sm leading-6 text-muted-foreground">{page.description}</p>
                <span className="mt-5 inline-flex font-semibold text-primary">
                  View {page.trade.toLowerCase()} estimate template
                </span>
              </Link>
            );
          })}
        </div>
      </section>
    </main>
  );
}
