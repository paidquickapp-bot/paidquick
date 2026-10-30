// @polsia:user-owned — public invoice generator shell.
import type { Metadata } from 'next';
import Link from 'next/link';
import { InvoiceEditor } from '@/components/custom/invoice-editor';
import { seoMetadata } from '@/lib/seo';

const invoiceTitle = 'Free invoice generator: no signup to start.';
const invoiceDescription =
  'Create and preview an invoice without an account. Verify one email address only when you are ready to receive the PDF.';
export const metadata: Metadata = seoMetadata({
  title: invoiceTitle,
  description: invoiceDescription,
  path: '/invoice',
  image: '/sample-invoice-og.png?v=2',
});

export default function InvoicePage() {
  return (
    <main className="invoice-page">
      <section className="invoice-intro" aria-labelledby="invoice-title">
        <p className="invoice-kicker">PaidQuick / free tool</p>
        <h1 id="invoice-title">Free invoice generator: no signup to start.</h1>
        <p>
          Fill in the essentials, choose a look, and get a polished PDF for your next client. No
          account is needed to create or preview an invoice. We ask for one verified email only when
          you request PDF delivery.
        </p>
      </section>
      <InvoiceEditor />
      <section
        className="mx-auto max-w-5xl px-5 pb-12 sm:px-8"
        aria-labelledby="trade-invoice-templates"
      >
        <div className="rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8">
          <h2
            id="trade-invoice-templates"
            className="font-display text-2xl tracking-tight sm:text-3xl"
          >
            Need a trade-specific starting point?
          </h2>
          <p className="mt-3 max-w-2xl leading-7 text-muted-foreground">
            Browse invoice examples for service businesses, with sample line items and payment terms
            you can adapt.
          </p>
          <Link
            href="/invoice-templates"
            className="mt-5 inline-flex font-semibold text-primary underline-offset-4 hover:underline"
          >
            Browse invoice templates
          </Link>
        </div>
      </section>
    </main>
  );
}
