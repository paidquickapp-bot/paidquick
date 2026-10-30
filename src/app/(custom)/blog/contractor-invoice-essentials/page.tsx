// @polsia:user-owned — public PaidQuick contractor invoice guide.
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArticleStructuredData } from '@/components/custom/seo/structured-data';
import { seoMetadata } from '@/lib/seo';

const articleTitle = 'Contractor Invoice Essentials: What to Include on Every Invoice';
const articleDescription =
  'A practical contractor invoice checklist covering business and client details, labor, materials, adjustments, and final totals.';
const articlePath = '/blog/contractor-invoice-essentials';

export const metadata: Metadata = seoMetadata({
  title: articleTitle,
  description: articleDescription,
  path: articlePath,
  type: 'article',
});

const contents = [
  { label: 'Put the right details at the top', id: 'invoice-header-details' },
  { label: 'Separate labor from materials', id: 'labor-and-materials' },
  { label: 'Show the math from subtotal to total', id: 'subtotal-to-total' },
  { label: 'Use a final contractor checklist', id: 'final-checklist' },
];

const templateLinkClass =
  'font-semibold text-primary underline decoration-primary/30 underline-offset-4 transition-colors hover:text-primary/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2';

export default function ContractorInvoiceEssentialsPage() {
  return (
    <main className="blog-page bg-background text-foreground">
      <ArticleStructuredData
        headline={articleTitle}
        description={articleDescription}
        path={articlePath}
      />
      <article className="mx-auto max-w-4xl px-5 py-16 sm:px-8 sm:py-24">
        <header className="mx-auto max-w-3xl border-b border-border pb-12 text-center sm:pb-16">
          <p className="mb-5 text-xs font-bold uppercase tracking-[0.2em] text-primary">
            PaidQuick contractor guide
          </p>
          <h1 className="font-display text-4xl leading-[1.05] tracking-tight sm:text-6xl">
            {articleTitle}
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-muted-foreground sm:text-xl">
            A field-ready checklist for turning completed work into an invoice a client can match to
            the job, the agreement, and the amount due.
          </p>
          <Link
            href="/invoice"
            className="mt-8 inline-flex rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            Create an invoice
          </Link>
        </header>

        <div className="mx-auto mt-12 max-w-3xl">
          <p className="text-lg leading-8 sm:text-xl sm:leading-9">
            Contractor invoices have to do more than show a balance. They should tell a client who
            did the work, which property or project the charge belongs to, what was completed, and
            how the final number was calculated. This guide focuses on those contractor-specific
            building blocks and a worked example you can adapt to your own scope and prices.
          </p>

          <nav
            aria-label="In this article"
            className="my-12 rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8"
          >
            <h2 className="font-display text-2xl tracking-tight">In this article</h2>
            <ol className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
              {contents.map((item) => (
                <li key={item.id}>
                  <a href={`#${item.id}`} className={templateLinkClass}>
                    {item.label}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <div className="space-y-12 text-base leading-8 sm:text-lg sm:leading-9">
            <section aria-labelledby="invoice-header-details">
              <h2
                id="invoice-header-details"
                className="font-display text-3xl leading-tight tracking-tight sm:text-4xl"
              >
                1. Put the right details at the top
              </h2>
              <p className="mt-5">
                Start with the details that identify the people, job, and document. Your business
                name, phone number, email, and mailing address give the client a reliable way to
                match the invoice to your company. Add the client or property owner name, billing
                address, service address, and the best project contact when those are different.
              </p>
              <p className="mt-5">
                Then add an invoice number, issue date, due date, and the project or estimate
                reference. For a remodel or repair, name the property and the phase completed. For
                recurring trade work, state the service period or visit dates. A short project label
                such as “Maple Street kitchen remodel — cabinet installation” is more useful than
                “April services.”
              </p>
              <div className="mt-6 rounded-3xl bg-secondary/60 p-6 sm:p-8">
                <h3 className="font-display text-2xl tracking-tight">Header example</h3>
                <dl className="mt-5 grid gap-4 text-base leading-7 sm:grid-cols-2">
                  <div>
                    <dt className="font-semibold text-foreground">From</dt>
                    <dd className="text-muted-foreground">
                      Northline Electric LLC · (555) 010-0142 · billing@example.invalid
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-foreground">Bill to</dt>
                    <dd className="text-muted-foreground">Jordan Lee · 18 Maple Street</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-foreground">Project</dt>
                    <dd className="text-muted-foreground">Kitchen circuit upgrade</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-foreground">Invoice</dt>
                    <dd className="text-muted-foreground">INV-1042 · Issued May 6 · Due May 20</dd>
                  </div>
                </dl>
                <p className="mt-5 text-sm leading-6 text-muted-foreground">
                  Sample details only — replace them with your real business and client information.
                </p>
              </div>
            </section>

            <section aria-labelledby="labor-and-materials">
              <h2
                id="labor-and-materials"
                className="font-display text-3xl leading-tight tracking-tight sm:text-4xl"
              >
                2. Separate labor from materials
              </h2>
              <p className="mt-5">
                Make the completed work visible by listing labor and materials as separate lines
                whenever the distinction helps the client review the job. For labor, show the task,
                quantity or hours, rate, and line amount. For materials, name the item and quantity
                or unit so the charge is understandable. Keep approved change orders or extra work
                on their own line rather than burying them inside a general “labor” charge.
              </p>
              <p className="mt-5">
                A contractor does not need to expose every internal cost or margin. The goal is a
                useful record of the agreed basis for the charge. If you bill a fixed price,
                describe the scope and show one fixed-price amount. If you bill time and materials,
                make the hours, rate, items, and quantities visible.
              </p>
              <div className="mt-6 overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
                <p className="border-b border-border px-5 py-4 text-sm font-semibold text-primary sm:px-6">
                  Worked example — sample scope and prices
                </p>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[34rem] text-left text-base leading-7">
                    <caption className="sr-only">Sample contractor invoice line items</caption>
                    <thead className="bg-secondary/55 text-sm text-muted-foreground">
                      <tr>
                        <th scope="col" className="px-5 py-3 font-semibold sm:px-6">
                          Description
                        </th>
                        <th scope="col" className="px-5 py-3 font-semibold sm:px-6">
                          Calculation
                        </th>
                        <th scope="col" className="px-5 py-3 text-right font-semibold sm:px-6">
                          Amount
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      <tr>
                        <td className="px-5 py-4 font-semibold text-card-foreground sm:px-6">
                          Labor — circuit installation
                        </td>
                        <td className="px-5 py-4 text-muted-foreground sm:px-6">8 hours × $85</td>
                        <td className="px-5 py-4 text-right text-muted-foreground sm:px-6">
                          $680.00
                        </td>
                      </tr>
                      <tr>
                        <td className="px-5 py-4 font-semibold text-card-foreground sm:px-6">
                          Materials — cable and breakers
                        </td>
                        <td className="px-5 py-4 text-muted-foreground sm:px-6">1 lot × $240</td>
                        <td className="px-5 py-4 text-right text-muted-foreground sm:px-6">
                          $240.00
                        </td>
                      </tr>
                      <tr>
                        <td className="px-5 py-4 font-semibold text-card-foreground sm:px-6">
                          Approved change — outlet relocation
                        </td>
                        <td className="px-5 py-4 text-muted-foreground sm:px-6">1 task × $125</td>
                        <td className="px-5 py-4 text-right text-muted-foreground sm:px-6">
                          $125.00
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <p className="border-t border-border px-5 py-4 text-sm leading-6 text-muted-foreground sm:px-6">
                  Use these figures as formatting examples, not as a recommended rate or quote.
                </p>
              </div>
              <p className="mt-6">
                Trade-specific templates can help you start with the right vocabulary. Try the{' '}
                <Link href="/invoice-template/lawn-care" className={templateLinkClass}>
                  lawn care invoice template
                </Link>{' '}
                for visits, cleanups, and materials, the{' '}
                <Link href="/invoice-template/cleaning" className={templateLinkClass}>
                  cleaning invoice template
                </Link>{' '}
                for recurring services and supplies, the{' '}
                <Link href="/invoice-template/painting" className={templateLinkClass}>
                  painting invoice template
                </Link>{' '}
                for rooms, preparation, and project phases, or the{' '}
                <Link href="/invoice-template/pressure-washing" className={templateLinkClass}>
                  pressure washing invoice template
                </Link>{' '}
                for surfaces and treatments.
              </p>
            </section>

            <section aria-labelledby="subtotal-to-total">
              <h2
                id="subtotal-to-total"
                className="font-display text-3xl leading-tight tracking-tight sm:text-4xl"
              >
                3. Show the math from subtotal to total
              </h2>
              <p className="mt-5">
                A client should be able to follow the invoice from line items to the amount due
                without guessing. Add the line amounts to get the subtotal, then show only the
                adjustments that actually apply to this job: an agreed discount, deposit or prior
                payment, tax, delivery charge, disposal fee, or other documented addition. Label
                each adjustment clearly and show the final total as its own line.
              </p>
              <div className="mt-6 rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8">
                <h3 className="font-display text-2xl tracking-tight">The arithmetic</h3>
                <dl className="mt-5 space-y-3 text-base leading-7 sm:text-lg">
                  <div className="flex items-center justify-between gap-6 border-b border-border pb-3">
                    <dt>Labor: 8 × $85</dt>
                    <dd className="font-semibold">$680.00</dd>
                  </div>
                  <div className="flex items-center justify-between gap-6 border-b border-border pb-3">
                    <dt>Materials</dt>
                    <dd className="font-semibold">$240.00</dd>
                  </div>
                  <div className="flex items-center justify-between gap-6 border-b border-border pb-3">
                    <dt>Approved change</dt>
                    <dd className="font-semibold">$125.00</dd>
                  </div>
                  <div className="flex items-center justify-between gap-6 border-b border-border pb-3 font-semibold">
                    <dt>Subtotal: $680 + $240 + $125</dt>
                    <dd>$1,045.00</dd>
                  </div>
                  <div className="flex items-center justify-between gap-6 border-b border-border pb-3">
                    <dt>Deposit already paid</dt>
                    <dd className="font-semibold">−$300.00</dd>
                  </div>
                  <div className="flex items-center justify-between gap-6 text-lg font-bold text-primary sm:text-xl">
                    <dt>Total due: $1,045 − $300</dt>
                    <dd>$745.00</dd>
                  </div>
                </dl>
              </div>
              <p className="mt-6">
                If tax applies, show the rate or amount according to your local requirements and
                agreement. If no tax, deposit, discount, or adjustment applies, do not add a made-up
                line just to fill the summary. The final amount should represent the balance for
                this invoice—not a generic example copied from another job.
              </p>
            </section>

            <section aria-labelledby="final-checklist">
              <h2
                id="final-checklist"
                className="font-display text-3xl leading-tight tracking-tight sm:text-4xl"
              >
                4. Use a final contractor checklist
              </h2>
              <p className="mt-5">
                Before sending, compare the invoice with your estimate, contract, work order, and
                job notes. This last pass catches the practical details that are easiest to miss
                after a long day on site.
              </p>
              <ul className="mt-6 space-y-3 rounded-3xl bg-secondary/60 p-6 sm:p-8">
                <li>□ Business name and contact details are current.</li>
                <li>□ Client, billing, and service or project details identify the job.</li>
                <li>□ Labor, materials, and approved extras have useful descriptions.</li>
                <li>□ Quantities, rates, line amounts, subtotal, adjustments, and total agree.</li>
                <li>
                  □ Invoice number, issue date, due date, and payment instructions are present.
                </li>
              </ul>
              <p className="mt-6">
                When your details and math are ready,{' '}
                <Link href="/invoice" className={templateLinkClass}>
                  use the PaidQuick invoice maker
                </Link>{' '}
                to turn the scope into a clean invoice you can review and send.
              </p>
            </section>
          </div>

          <footer className="mt-16 rounded-3xl bg-primary p-8 text-primary-foreground sm:mt-20 sm:p-12">
            <h2 className="font-display text-3xl leading-tight tracking-tight sm:text-4xl">
              Turn the completed job into a clear invoice
            </h2>
            <p className="mt-4 max-w-2xl text-base leading-7 text-primary-foreground/85 sm:text-lg">
              Add your client details, labor, materials, adjustments, and final total in one place.
            </p>
            <Link
              href="/invoice"
              className="mt-7 inline-flex rounded-full bg-background px-6 py-3 font-semibold text-foreground transition-colors hover:bg-background/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-primary"
            >
              Use the invoice maker
            </Link>
          </footer>
        </div>
      </article>
    </main>
  );
}
