// @polsia:user-owned — trade-specific invoice template landing pages.
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BreadcrumbJsonLd } from '@/components/custom/seo/structured-data';
import { Button } from '@/components/ui/button';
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
import { seoMetadata } from '@/lib/seo';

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

  const relatedPages =
    page.relatedTrades ?? invoiceTemplateSlugs.filter((relatedSlug) => relatedSlug !== page.slug);

  return (
    <main className="min-h-screen bg-background text-foreground">
      <BreadcrumbJsonLd
        items={[
          { name: 'Home', path: '/' },
          { name: 'Invoice templates', path: '/invoice-templates' },
          { name: `${page.trade} invoice template`, path: `/invoice-template/${page.slug}` },
        ]}
      />
      <section className="border-b border-border bg-secondary/45">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-[1fr_20rem] lg:items-end lg:gap-16">
          <div className="max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
              {page.eyebrow}
            </p>
            <h1 className="mt-5 font-display text-4xl leading-[1.04] tracking-tight sm:text-6xl">
              {page.title.replace(' | PaidQuick', '')}
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-muted-foreground sm:text-xl">
              {page.intro}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link href={`/invoice?trade=${page.slug}`}>Create your free invoice</Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/signup?plan=monthly">Start the 7-day free trial</Link>
              </Button>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">{pricingSummary}</p>
          </div>
          <aside className="rounded-3xl border border-border bg-card p-6 shadow-sm">
            <p className="text-sm font-semibold text-primary">
              Built for {page.trade.toLowerCase()} pros
            </p>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              No PaidQuick fees are added to the free invoice maker. Your payment provider may have
              its own terms or charges.
            </p>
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
            </ul>
          </div>
        </section>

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
          <Button asChild variant="outline" className="mt-8">
            <Link href={`/invoice?trade=${page.slug}`}>Open the free invoice maker</Link>
          </Button>
        </section>
      </article>
    </main>
  );
}
