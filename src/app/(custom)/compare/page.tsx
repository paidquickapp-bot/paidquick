// @polsia:user-owned — PaidQuick versus the top 5 invoicing apps, with sourced prices.

import type { Metadata } from 'next';
import Link from 'next/link';
import { ComparisonSources } from '@/components/custom/comparison-sources';
import { ComparisonTable } from '@/components/custom/comparison-table';
import { Button } from '@/components/ui/button';
import { getTopAppsComparisonContent, topAppsSources } from '@/lib/comparison/content';
import { seoMetadata } from '@/lib/seo';

const title = 'PaidQuick vs. the Top 5 Invoicing Apps: Price Comparison';
const description =
  'PaidQuick vs. Invoice Fly, Invoice Simple, Invoice2go, Joist and Square Invoices. PaidQuick Pro is $5/month or $39/year with free unlimited invoices; most invoicing apps charge $7–$39 a month. Sourced prices, checked Oct 30, 2026.';

export const metadata: Metadata = seoMetadata({ title, description, path: '/compare' });

const plans = [
  {
    name: 'Free',
    price: '$0',
    points: [
      'Unlimited invoices, no signup',
      'Instant PDF download',
      'Venmo, Cash App, PayPal and Zelle payment info',
      'Basic template with a small “Made with PaidQuick” footer',
    ],
  },
  {
    name: 'Pro',
    price: '$5/month or $39/year',
    points: [
      'Your logo and every template',
      'Estimates with deposits',
      'Card payments through your own Stripe',
      'Automatic reminders and recurring invoices',
      'Saved clients, payment tracking and a client portal',
    ],
  },
] as const;

export default function ComparePage() {
  const content = getTopAppsComparisonContent();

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
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <Button asChild size="lg" className="w-full sm:w-auto">
              <Link href="/invoice">Make a free invoice</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="w-full sm:w-auto">
              <Link href="/signup">Try Pro free for 7 days</Link>
            </Button>
          </div>
          <p className="text-sm text-muted-foreground">
            No card needed for the trial. The $39 yearly plan is paid once and does not auto-renew.
          </p>
        </header>

        <section aria-label="PaidQuick plans" className="grid gap-4 sm:grid-cols-2">
          {plans.map((plan) => (
            <article key={plan.name} className="rounded-2xl border bg-card p-5 shadow-sm sm:p-6">
              <h2 className="text-lg font-semibold">
                PaidQuick {plan.name}{' '}
                <span className="font-normal text-muted-foreground">· {plan.price}</span>
              </h2>
              <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-6 text-muted-foreground">
                {plan.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </article>
          ))}
        </section>

        <ComparisonTable content={content} mobileLayout="by-product" />

        <ComparisonSources disclaimer={content.disclaimer} sources={topAppsSources} />

        <p className="text-sm text-muted-foreground">
          Looking at one app in detail?{' '}
          <Link
            href="/compare/invoice-fly"
            className="font-semibold text-primary underline-offset-4 hover:underline"
          >
            PaidQuick vs. Invoice Fly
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
