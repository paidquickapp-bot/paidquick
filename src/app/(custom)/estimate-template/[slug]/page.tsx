// @polsia:user-owned — trade-specific estimate template landing pages.

import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BreadcrumbJsonLd } from '@/components/custom/seo/structured-data';
import {
  type EstimateTemplateSlug,
  estimateTemplatePages,
  estimateTemplateSlugs,
} from '@/lib/business/estimate-template-pages';
import { getPublicProPricingSummary } from '@/lib/business/pro';
import {
  spanishEstimateTemplatePages,
  spanishEstimateTemplateSlugs,
  templateLanguageAlternates,
} from '@/lib/business/spanish-template-pages';
import { seoMetadata } from '@/lib/seo';

type PageProps = { params: Promise<{ slug: string }> };

export const dynamic = 'force-dynamic';

export function generateStaticParams() {
  return estimateTemplateSlugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const page = estimateTemplatePages[slug as EstimateTemplateSlug];
  if (!page) return {};

  const canonical = `/estimate-template/${page.slug}`;
  const spanishSlug = spanishEstimateTemplateSlugs.find(
    (candidate) => spanishEstimateTemplatePages[candidate]?.enSlug === page.slug,
  );
  return seoMetadata({
    title: `${page.title} | PaidQuick`,
    description: page.description,
    path: canonical,
    ...(spanishSlug
      ? {
          languages: templateLanguageAlternates(
            canonical,
            `/es/plantilla-cotizacion/${spanishSlug}`,
          ),
        }
      : {}),
  });
}

export default async function EstimateTemplatePage({ params }: PageProps) {
  const { slug } = await params;
  const page = estimateTemplatePages[slug as EstimateTemplateSlug];
  if (!page) notFound();
  const pricingSummary = getPublicProPricingSummary();

  return (
    <main className="min-h-screen bg-background text-foreground">
      <BreadcrumbJsonLd
        items={[
          { name: 'Home', path: '/' },
          { name: 'Estimate templates', path: '/estimate-templates' },
          { name: page.trade, path: `/estimate-template/${page.slug}` },
        ]}
      />
      <section className="border-b border-border bg-secondary/45">
        <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-20">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
            PaidQuick Pro / estimate template
          </p>
          <h1 className="mt-5 max-w-4xl font-display text-4xl leading-[1.04] tracking-tight sm:text-6xl">
            {page.title}
          </h1>
          <p className="mt-6 max-w-3xl text-lg leading-8 text-muted-foreground sm:text-xl">
            {page.intro}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/pro"
              className="inline-flex min-h-12 items-center rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              Explore Pro estimates and deposits
            </Link>
            <Link
              href="/signup?plan=monthly"
              className="inline-flex min-h-12 items-center rounded-full border border-border px-6 py-3 font-semibold text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              Start the 7-day free trial
            </Link>
          </div>
          <p className="mt-3 text-sm text-muted-foreground">{pricingSummary}</p>
        </div>
      </section>
      <article className="mx-auto max-w-4xl px-5 py-12 sm:px-8 sm:py-16">
        <section aria-labelledby="estimate-scope">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
            Estimate outline
          </p>
          <h2 id="estimate-scope" className="mt-3 font-display text-3xl tracking-tight sm:text-4xl">
            Describe the work before it begins
          </h2>
          <p className="mt-4 max-w-3xl text-base leading-8 text-muted-foreground">{page.scope}</p>
          <div className="mt-7 overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
            <ul className="divide-y divide-border">
              {page.items.map((item) => (
                <li
                  key={item.label}
                  className="flex flex-col gap-1 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-6"
                >
                  <span className="font-semibold text-card-foreground">{item.label}</span>
                  <span className="text-sm text-muted-foreground">{item.example}</span>
                </li>
              ))}
            </ul>
          </div>
          <p className="mt-4 text-sm leading-6 text-muted-foreground">
            Example line items only. Confirm the scope and amounts with your customer before sending
            an estimate.
          </p>
        </section>
        <section
          className="mt-10 rounded-3xl border border-border bg-card p-6 sm:p-8"
          aria-labelledby="pro-estimates"
        >
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
            PaidQuick Pro
          </p>
          <h2 id="pro-estimates" className="mt-3 font-display text-3xl tracking-tight sm:text-4xl">
            Estimates with optional deposits
          </h2>
          <p className="mt-4 max-w-3xl leading-7 text-muted-foreground">
            PaidQuick Pro lets you prepare estimates for client review and request an optional
            deposit as part of the estimate workflow. Start the trial from signup to explore the
            feature in your account.
          </p>
          <Link
            href="/pro"
            className="mt-5 inline-flex font-semibold text-primary underline-offset-4 hover:underline"
          >
            See PaidQuick Pro
          </Link>
        </section>
      </article>
    </main>
  );
}
