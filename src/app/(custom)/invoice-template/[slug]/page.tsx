// @polsia:user-owned — trade-specific invoice template landing pages.
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BreadcrumbJsonLd, JsonLd } from '@/components/custom/seo/structured-data';
import { Button } from '@/components/ui/button';
import { estimateTemplatePages } from '@/lib/business/estimate-template-pages';
import {
  type InvoiceTemplateSlug,
  invoiceTemplatePages,
  invoiceTemplateSlugs,
} from '@/lib/business/invoice-template-pages';
import { getPublicProPricingSummary } from '@/lib/business/pro';
import {
  spanishInvoiceTemplatePages,
  spanishInvoiceTemplateSlugs,
  templateLanguageAlternates,
} from '@/lib/business/spanish-template-pages';
import { tradeLandingPages, tradeLandingPath } from '@/lib/business/trade-landing-pages';
import { seoMetadata } from '@/lib/seo';

/** Parses the "= $1,234.00" amount at the end of a sample line, or null. */
function sampleAmountCents(example: string): number | null {
  const match = /=\s*\$([\d,]+\.\d{2})\s*$/.exec(example);
  if (!match) return null;
  const amount = match[1];
  if (!amount) return null;
  return Math.round(Number(amount.replace(/,/g, '')) * 100);
}

function formatUsd(cents: number): string {
  return `$${(cents / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

type PageProps = { params: Promise<{ slug: string }> };

export const dynamic = 'force-dynamic';

export function generateStaticParams() {
  return invoiceTemplateSlugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const page = invoiceTemplatePages[slug as InvoiceTemplateSlug];
  if (!page) return {};

  const canonical = `/invoice-template/${page.slug}`;
  const spanishSlug = spanishInvoiceTemplateSlugs.find(
    (candidate) => spanishInvoiceTemplatePages[candidate].enSlug === page.slug,
  );
  return seoMetadata({
    title: page.title,
    description: page.description,
    path: canonical,
    ...(spanishSlug
      ? {
          languages: templateLanguageAlternates(canonical, `/es/plantilla-factura/${spanishSlug}`),
        }
      : {}),
  });
}

export default async function InvoiceTemplatePage({ params }: PageProps) {
  const { slug } = await params;
  const page = invoiceTemplatePages[slug as InvoiceTemplateSlug];
  if (!page) notFound();
  const pricingSummary = getPublicProPricingSummary();

  const freeInvoiceHref = `/invoice?trade=${page.slug}`;
  const relatedPages =
    page.relatedTrades ?? invoiceTemplateSlugs.filter((relatedSlug) => relatedSlug !== page.slug);
  const tradeLower = page.trade.toLowerCase();
  const heading = page.h1 ?? page.title.replace(' | PaidQuick', '');
  const lead =
    page.lead ??
    `Make a ${tradeLower} invoice in your browser and download the PDF free. No signup, no account, and no PaidQuick fees.`;
  const sampleCents = page.lineItems.map((item) => sampleAmountCents(item.example));
  const sampleTotal = sampleCents.every((cents) => cents !== null)
    ? formatUsd(sampleCents.reduce<number>((sum, cents) => sum + (cents ?? 0), 0))
    : null;
  const tradeLanding = page.slug in tradeLandingPages ? tradeLandingPath(page.slug) : null;

  return (
    <main className="min-h-screen bg-background text-foreground">
      <BreadcrumbJsonLd
        items={[
          { name: 'Home', path: '/' },
          { name: 'Invoice templates', path: '/invoice-templates' },
          { name: `${page.trade} invoice template`, path: `/invoice-template/${page.slug}` },
        ]}
      />
      {page.workedExample ? (
        <JsonLd
          data={{
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: page.faq.map((item) => ({
              '@type': 'Question',
              name: item.question,
              acceptedAnswer: { '@type': 'Answer', text: item.answer },
            })),
          }}
        />
      ) : null}
      <section className="border-b border-border bg-secondary/45">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-[1fr_20rem] lg:items-end lg:gap-16">
          <div className="max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
              {page.eyebrow}
            </p>
            <h1 className="mt-5 font-display text-4xl leading-[1.04] tracking-tight sm:text-6xl">
              {heading}
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-muted-foreground sm:text-xl">
              {lead}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link href={`/invoice?trade=${page.slug}`}>Create your free invoice</Link>
              </Button>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">
              Free: unlimited invoices and PDF downloads, no account needed. PaidQuick adds no fees.
            </p>
          </div>
          <aside
            className="rounded-3xl border border-border bg-card p-6 shadow-sm"
            aria-labelledby="pro-option"
          >
            <p id="pro-option" className="text-sm font-semibold text-primary">
              Optional: PaidQuick Pro
            </p>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              For deposits, payment tracking and automatic reminders. Not needed for the free
              invoice.
            </p>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">{pricingSummary}</p>
            <Button asChild variant="outline" className="mt-4 w-full">
              <Link href="/signup?plan=monthly">Start the 7-day free trial</Link>
            </Button>
            <p className="mt-2 text-xs text-muted-foreground">No card needed for the trial.</p>
          </aside>
        </div>
      </section>

      <article className="mx-auto max-w-4xl px-5 py-14 sm:px-8 sm:py-20">
        <div className="max-w-3xl space-y-6 text-base leading-8 sm:text-lg sm:leading-9">
          <p>{page.intro}</p>
          {page.details.map((detail) => (
            <p key={detail}>{detail}</p>
          ))}
        </div>

        {page.whatToInclude ? (
          <section
            className="mt-14 rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8"
            aria-labelledby="invoice-details"
          >
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
              Start with clarity
            </p>
            <h2
              id="invoice-details"
              className="mt-3 font-display text-3xl tracking-tight sm:text-4xl"
            >
              {page.whatToInclude.heading}
            </h2>
            <ul className="mt-6 grid gap-3 text-base leading-7 sm:grid-cols-2">
              {page.whatToInclude.items.map((item) => (
                <li key={item.label} className="rounded-2xl bg-secondary/55 p-4">
                  <span className="block font-semibold text-card-foreground">{item.label}</span>
                  <span className="mt-1 block text-muted-foreground">{item.body}</span>
                </li>
              ))}
            </ul>
          </section>
        ) : (
          <section
            className="mt-14 rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8"
            aria-labelledby="invoice-details"
          >
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
              Start with clarity
            </p>
            <h2
              id="invoice-details"
              className="mt-3 font-display text-3xl tracking-tight sm:text-4xl"
            >
              Details to include on your invoice
            </h2>
            <ul className="mt-6 grid gap-3 text-base leading-7 text-muted-foreground sm:grid-cols-2">
              <li className="rounded-2xl bg-secondary/55 p-4">
                Your business name and contact details
              </li>
              <li className="rounded-2xl bg-secondary/55 p-4">Client name and service address</li>
              <li className="rounded-2xl bg-secondary/55 p-4">
                Invoice number, issue date, and due date
              </li>
              <li className="rounded-2xl bg-secondary/55 p-4">
                Itemized work, quantity, rate, and total
              </li>
            </ul>
          </section>
        )}

        <section className="mt-14" aria-labelledby="sample-line-items">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
            Sample pricing
          </p>
          <h2
            id="sample-line-items"
            className="mt-3 font-display text-3xl tracking-tight sm:text-4xl"
          >
            Example line items to adapt
          </h2>
          <p className="mt-4 max-w-2xl leading-7 text-muted-foreground">
            These are sample entries for formatting only. Replace them with the scope and prices you
            agreed with your client.
          </p>
          {page.priceContext ? (
            <p className="mt-3 max-w-3xl rounded-2xl bg-secondary/55 p-4 text-sm leading-6 text-muted-foreground">
              {page.priceContext}
            </p>
          ) : null}
          <div className="mt-6 overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
            <ul className="divide-y divide-border">
              {page.lineItems.map((item) => (
                <li
                  key={item.label}
                  className="flex flex-col gap-1 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-6"
                >
                  <span className="font-semibold text-card-foreground">{item.label}</span>
                  <span className="text-sm text-muted-foreground">{item.example}</span>
                </li>
              ))}
              {sampleTotal ? (
                <li className="flex flex-col gap-1 bg-secondary/55 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-6">
                  <span className="font-semibold text-card-foreground">Sample total</span>
                  <span className="font-semibold text-card-foreground">{sampleTotal}</span>
                </li>
              ) : null}
            </ul>
          </div>
        </section>

        <section className="mt-14" aria-labelledby="deposits">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">Deposits</p>
          <h2 id="deposits" className="mt-3 font-display text-3xl tracking-tight sm:text-4xl">
            How to show a deposit on a {tradeLower} invoice
          </h2>
          <p className="mt-4 max-w-3xl leading-7 text-muted-foreground">
            On the final invoice, show the full job price, the deposit already received (with the
            date and payment method) and the balance due.
          </p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="rounded-3xl border border-border bg-card p-6 shadow-sm">
              <p className="font-semibold text-card-foreground">Free invoice</p>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Line items cannot be negative and there is no deposit field. Write the job total,
                the deposit received and the balance due in the payment notes, and bill the line at
                the balance.
              </p>
              <Link
                href={`/invoice?trade=${page.slug}`}
                className="mt-3 inline-block text-sm font-semibold text-primary underline-offset-4 hover:underline"
              >
                Open the free invoice maker
              </Link>
            </div>
            <div className="rounded-3xl border border-border bg-card p-6 shadow-sm">
              <p className="font-semibold text-card-foreground">PaidQuick Pro</p>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Send an estimate that asks for a deposit, or record a deposit payment on the
                invoice. The balance updates on the invoice link and PDF. Nothing is marked paid
                until you confirm it.
              </p>
              <Link
                href="/pro"
                className="mt-3 inline-block text-sm font-semibold text-primary underline-offset-4 hover:underline"
              >
                See what Pro adds
              </Link>
            </div>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">
            Step-by-step example:{' '}
            <Link
              href="/blog/how-to-show-a-deposit-on-an-invoice"
              className="font-semibold text-primary underline-offset-4 hover:underline"
            >
              how to show a deposit on an invoice
            </Link>
            .
          </p>
        </section>

        {page.workedExample ? (
          <section className="mt-14" aria-labelledby="worked-example">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
              Example job
            </p>
            <h2
              id="worked-example"
              className="mt-3 font-display text-3xl tracking-tight sm:text-4xl"
            >
              {page.workedExample.heading}
            </h2>
            <p className="mt-4 max-w-3xl leading-7 text-muted-foreground">
              {page.workedExample.intro}
            </p>
            <div className="mt-6 overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
              <ul className="divide-y divide-border">
                {page.workedExample.lines.map((line) => (
                  <li key={line.description} className="px-5 py-4 sm:px-6">
                    <p className="font-semibold text-card-foreground">{line.description}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {line.quantity} × {line.rate} = {line.amount}
                    </p>
                  </li>
                ))}
                <li className="flex items-center justify-between px-5 py-4 font-semibold sm:px-6">
                  <span>Total</span>
                  <span>{page.workedExample.total}</span>
                </li>
              </ul>
              <p className="border-t border-border bg-secondary/55 px-5 py-4 text-sm leading-6 text-muted-foreground sm:px-6">
                <span className="font-semibold text-card-foreground">Notes: </span>
                {page.workedExample.notes}
              </p>
            </div>
            <ul className="mt-5 max-w-3xl list-disc space-y-2 pl-5 text-sm leading-6 text-muted-foreground">
              {page.workedExample.takeaways.map((takeaway) => (
                <li key={takeaway}>{takeaway}</li>
              ))}
            </ul>
          </section>
        ) : null}

        <section
          className="mt-14 rounded-3xl bg-primary p-6 text-primary-foreground sm:p-8"
          aria-labelledby="payment-terms"
        >
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary-foreground/75">
            Get paid clearly
          </p>
          <h2 id="payment-terms" className="mt-3 font-display text-3xl tracking-tight sm:text-4xl">
            Set payment terms your client can follow
          </h2>
          <p className="mt-4 max-w-3xl leading-8 text-primary-foreground/90">{page.terms}</p>
        </section>

        {[
          { id: 'deposit-tips', eyebrow: 'Deposits', tips: page.depositTips },
          { id: 'change-orders', eyebrow: 'Change orders', tips: page.changeOrderTips },
        ].map(({ id, eyebrow, tips }) =>
          tips ? (
            <section key={id} className="mt-14" aria-labelledby={id}>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
                {eyebrow}
              </p>
              <h2 id={id} className="mt-3 font-display text-3xl tracking-tight sm:text-4xl">
                {tips.heading}
              </h2>
              <div className="mt-4 max-w-3xl space-y-4 leading-7 text-muted-foreground">
                {tips.paragraphs.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
            </section>
          ) : null,
        )}

        {page.workedExample ? (
          <section
            className="mt-14 rounded-3xl border border-border bg-card p-6 text-center shadow-sm sm:p-8"
            aria-labelledby="make-invoice"
          >
            <h2 id="make-invoice" className="font-display text-3xl tracking-tight sm:text-4xl">
              Make your free {page.trade.toLowerCase()} invoice
            </h2>
            <p className="mx-auto mt-3 max-w-xl leading-7 text-muted-foreground">
              Opens with {page.trade.toLowerCase()} sample lines you can edit. No sign-up, instant
              PDF download.
            </p>
            <Button asChild size="lg" className="mt-6">
              <Link href={freeInvoiceHref}>Create your free invoice</Link>
            </Button>
          </section>
        ) : null}

        <section className="mt-14" aria-labelledby="faq">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
            Quick answers
          </p>
          <h2 id="faq" className="mt-3 font-display text-3xl tracking-tight sm:text-4xl">
            {page.trade} invoice FAQ
          </h2>
          <div className="mt-6 divide-y divide-border rounded-3xl border border-border bg-card px-6 shadow-sm sm:px-8">
            {page.faq.map((item) => (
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

        {page.slug in estimateTemplatePages ? (
          <section
            className="mt-14 rounded-3xl border border-border bg-card p-6 sm:p-8"
            aria-labelledby="trade-estimate"
          >
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
              PaidQuick Pro
            </p>
            <h2
              id="trade-estimate"
              className="mt-3 font-display text-3xl tracking-tight sm:text-4xl"
            >
              Need an estimate first?
            </h2>
            <p className="mt-4 max-w-3xl leading-7 text-muted-foreground">
              See how to price and lay out a {tradeLower} estimate, with a worked example. Sending
              estimates for client approval is part of Pro.
            </p>
            <Link
              href={`/estimate-template/${page.slug}`}
              className="mt-5 inline-flex font-semibold text-primary underline-offset-4 hover:underline"
            >
              See the {tradeLower} estimate template
            </Link>
          </section>
        ) : null}

        <section className="mt-14 border-t border-border pt-12" aria-labelledby="more-templates">
          <h2 id="more-templates" className="font-display text-3xl tracking-tight sm:text-4xl">
            More free invoice templates
          </h2>
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            {relatedPages.map((relatedSlug) => {
              const relatedPage = invoiceTemplatePages[relatedSlug];
              return (
                <Link
                  key={relatedSlug}
                  href={`/invoice-template/${relatedSlug}`}
                  className="rounded-2xl border border-border bg-card p-5 font-semibold text-card-foreground transition-colors hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4"
                >
                  {relatedPage.trade} invoice template
                </Link>
              );
            })}
          </div>
          <Button asChild variant="outline" className="mt-5">
            <Link href="/invoice-templates">Browse every invoice trade template</Link>
          </Button>
          {tradeLanding ? (
            <Button asChild variant="outline" className="mt-5 ml-3">
              <Link href={tradeLanding}>Invoicing tips for {tradeLower} businesses</Link>
            </Button>
          ) : null}
          <Button asChild variant="outline" className="mt-8">
            <Link href={`/invoice?trade=${page.slug}`}>Open the free invoice maker</Link>
          </Button>
        </section>
      </article>
    </main>
  );
}
