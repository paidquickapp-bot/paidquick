// @polsia:user-owned — index of the "<trade> invoice app" pages.
import type { Metadata } from 'next';
import Link from 'next/link';
import { BreadcrumbJsonLd } from '@/components/custom/seo/structured-data';
import { Button } from '@/components/ui/button';
import {
  tradeLandingPages,
  tradeLandingPath,
  tradeLandingSlugs,
} from '@/lib/business/trade-landing-pages';
import { seoMetadata } from '@/lib/seo';

export const metadata: Metadata = seoMetadata({
  title: 'Free Invoice App for Service Trades | PaidQuick',
  description:
    'Free invoicing for lawn care, cleaning, pressure washing, handyman, painting, landscaping and contractors. Add Venmo, Cash App or Zelle and send a PDF. No signup.',
  path: '/for',
  locale: 'en_US',
  alternateLocale: ['es_US'],
  languages: { 'en-US': '/for', 'es-US': '/es/para', 'x-default': '/for' },
});

export default function TradeLandingIndexPage() {
  return (
    <main className="min-h-screen overflow-x-clip bg-background text-foreground">
      <BreadcrumbJsonLd
        items={[
          { name: 'Home', path: '/' },
          { name: 'Invoice apps by trade', path: '/for' },
        ]}
      />
      <section className="mx-auto max-w-5xl px-4 py-12 sm:px-8 sm:py-20">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
            PaidQuick for your trade
          </p>
          <a
            href="/es/para"
            hrefLang="es"
            lang="es"
            className="text-sm font-semibold text-primary underline decoration-primary/30 underline-offset-4"
          >
            Leer en español
          </a>
        </div>
        <h1 className="mt-5 font-display text-[2.25rem] leading-[1.06] tracking-tight text-balance sm:text-6xl">
          A free invoice app for the work you actually do
        </h1>
        <p className="mt-6 max-w-3xl text-lg leading-8 text-muted-foreground">
          A lawn route, a move-out clean and a three-week remodel all get billed differently. Pick
          your trade for line items, payment tips and answers that fit how you work. The invoice
          tool is the same everywhere: free, unlimited, instant PDF, no signup.
        </p>
        <ul className="mt-10 grid gap-4 sm:grid-cols-2">
          {tradeLandingSlugs.map((slug) => {
            const page = tradeLandingPages[slug];
            return (
              <li key={slug}>
                <Link
                  href={tradeLandingPath(slug)}
                  className="block h-full rounded-3xl border border-border bg-card p-6 shadow-sm transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4"
                >
                  <span className="block font-display text-2xl tracking-tight">{page.h1}</span>
                  <span className="mt-2 block text-base leading-7 text-muted-foreground">
                    {page.metaDescription}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <Button asChild size="lg" className="h-12 rounded-full px-6 text-base font-semibold">
            <Link href="/invoice">Make a free invoice</Link>
          </Button>
          <Button
            asChild
            size="lg"
            variant="outline"
            className="h-12 rounded-full px-6 text-base font-semibold"
          >
            <Link href="/invoice-templates">Browse invoice templates</Link>
          </Button>
        </div>
      </section>
    </main>
  );
}
