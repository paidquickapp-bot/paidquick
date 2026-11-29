// @polsia:user-owned — trade-specific estimate template landing pages.

import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BreadcrumbJsonLd, JsonLd } from '@/components/custom/seo/structured-data';
import {
  type EstimateTemplateSlug,
  estimateTemplatePages,
  estimateTemplateSlugs,
  estimateTemplateUpgrades,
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
  const upgrade = estimateTemplateUpgrades[page.slug];
  return seoMetadata({
    title: upgrade?.metaTitle ?? `${page.title} | PaidQuick`,
    description: upgrade?.description ?? page.description,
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
  const upgrade = estimateTemplateUpgrades[page.slug];

  return (
    <main className="min-h-screen bg-background text-foreground">
      <BreadcrumbJsonLd
        items={[
          { name: 'Home', path: '/' },
          { name: 'Estimate templates', path: '/estimate-templates' },
          { name: page.trade, path: `/estimate-template/${page.slug}` },
        ]}
      />
      {upgrade ? (
        <JsonLd
          data={{
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: upgrade.faq.map((item) => ({
              '@type': 'Question',
              name: item.question,
              acceptedAnswer: { '@type': 'Answer', text: item.answer },
            })),
          }}
        />
      ) : null}
      <section className="border-b border-border bg-secondary/45">
        <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-20">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
            PaidQuick Pro / estimate template
          </p>
          <h1 className="mt-5 max-w-4xl font-display text-4xl leading-[1.04] tracking-tight sm:text-6xl">
            {upgrade?.h1 ?? page.title}
          </h1>
          <p className="mt-6 max-w-3xl text-lg leading-8 text-muted-foreground sm:text-xl">
            {upgrade?.lead ?? page.intro}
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
        {upgrade ? (
          <>
            <section className="mt-14" aria-labelledby="estimate-pricing">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">Pricing</p>
              <h2
                id="estimate-pricing"
                className="mt-3 font-display text-3xl tracking-tight sm:text-4xl"
              >
                {upgrade.pricing.heading}
              </h2>
              <ul className="mt-6 grid gap-3 text-base leading-7 sm:grid-cols-2">
                {upgrade.pricing.items.map((item) => (
                  <li key={item.label} className="rounded-2xl bg-secondary/55 p-4">
                    <span className="block font-semibold text-card-foreground">{item.label}</span>
                    <span className="mt-1 block text-muted-foreground">{item.body}</span>
                  </li>
                ))}
              </ul>
            </section>
            <section className="mt-14" aria-labelledby="estimate-example">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
                Example estimate
              </p>
              <h2
                id="estimate-example"
                className="mt-3 font-display text-3xl tracking-tight sm:text-4xl"
              >
                {upgrade.workedExample.heading}
              </h2>
              <p className="mt-4 max-w-3xl leading-7 text-muted-foreground">
                {upgrade.workedExample.intro}
              </p>
              <div className="mt-6 overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
                <ul className="divide-y divide-border">
                  {upgrade.workedExample.lines.map((line) => (
                    <li key={line.description} className="px-5 py-4 sm:px-6">
                      <p className="font-semibold text-card-foreground">{line.description}</p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {line.quantity} × {line.rate} = {line.amount}
                      </p>
                    </li>
                  ))}
                  <li className="flex items-center justify-between px-5 py-4 font-semibold sm:px-6">
                    <span>Estimate total</span>
                    <span>{upgrade.workedExample.total}</span>
                  </li>
                </ul>
                <p className="border-t border-border bg-secondary/55 px-5 py-4 text-sm leading-6 text-muted-foreground sm:px-6">
                  <span className="font-semibold text-card-foreground">Notes: </span>
                  {upgrade.workedExample.notes}
                </p>
              </div>
              <ul className="mt-5 max-w-3xl list-disc space-y-2 pl-5 text-sm leading-6 text-muted-foreground">
                {upgrade.workedExample.takeaways.map((takeaway) => (
                  <li key={takeaway}>{takeaway}</li>
                ))}
              </ul>
            </section>
            <section
              className="mt-14 rounded-3xl border border-border bg-card p-6 sm:p-8"
              aria-labelledby="estimate-free-option"
            >
              <h2
                id="estimate-free-option"
                className="font-display text-2xl tracking-tight sm:text-3xl"
              >
                Free invoice, Pro estimates
              </h2>
              <p className="mt-3 max-w-3xl leading-7 text-muted-foreground">{upgrade.freeOption}</p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link
                  href={`/invoice-template/${page.slug}`}
                  className="inline-flex min-h-11 items-center rounded-full bg-primary px-5 py-2 font-semibold text-primary-foreground hover:bg-primary/90"
                >
                  {page.trade} invoice template
                </Link>
                <Link
                  href="/signup?plan=monthly"
                  className="inline-flex min-h-11 items-center rounded-full border border-border px-5 py-2 font-semibold text-foreground hover:bg-secondary"
                >
                  Start the 7-day free trial
                </Link>
              </div>
            </section>
            <section className="mt-14" aria-labelledby="estimate-faq">
              <h2 id="estimate-faq" className="font-display text-3xl tracking-tight sm:text-4xl">
                {page.trade} estimate FAQ
              </h2>
              <div className="mt-6 divide-y divide-border rounded-3xl border border-border bg-card px-6 shadow-sm sm:px-8">
                {upgrade.faq.map((item) => (
                  <details key={item.question} className="group py-5">
                    <summary className="cursor-pointer list-none pr-8 font-semibold text-card-foreground marker:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4">
                      {item.question}
                    </summary>
                    <p className="mt-3 max-w-3xl text-base leading-7 text-muted-foreground">
                      {item.answer}
                    </p>
                  </details>
                ))}
              </div>
            </section>
          </>
        ) : null}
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
