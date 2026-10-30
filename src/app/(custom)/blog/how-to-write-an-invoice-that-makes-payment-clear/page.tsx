// @polsia:user-owned — public PaidQuick editorial article.
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArticleStructuredData } from '@/components/custom/seo/structured-data';
import { seoMetadata } from '@/lib/seo';

const articleTitle = 'How to Write an Invoice That Makes Payment Clear';
const articleDescription =
  'A practical guide to useful line items, explicit due dates, agreed terms, and payment instructions clients can follow.';
const articlePath = '/blog/how-to-write-an-invoice-that-makes-payment-clear';

export const metadata: Metadata = seoMetadata({
  title: articleTitle,
  description: articleDescription,
  path: articlePath,
  type: 'article',
});

const contents = [
  { label: 'Start with the agreement', id: 'start-with-the-agreement' },
  { label: 'Itemize the work and amounts', id: 'itemize-work-and-amounts' },
  { label: 'Make the due date explicit', id: 'make-the-due-date-explicit' },
  { label: 'Give clear payment instructions', id: 'payment-instructions' },
  { label: 'Review before you send', id: 'review-before-sending' },
];

export default function PaymentClarityGuidePage() {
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
            PaidQuick invoice writing guide
          </p>
          <h1 className="font-display text-4xl leading-[1.05] tracking-tight sm:text-6xl">
            {articleTitle}
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-muted-foreground sm:text-xl">
            Use specific work descriptions, an agreed due date, and a payment next step your client
            can understand without guessing.
          </p>
          <Link
            href="/invoice"
            className="mt-8 inline-flex rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            Create an invoice now
          </Link>
        </header>

        <div className="mx-auto mt-12 max-w-3xl">
          <p className="text-lg leading-8 sm:text-xl sm:leading-9">
            A clear invoice gives a client one place to check the work, amount, timing, and next
            step. That can reduce avoidable questions and payment friction, but no invoice can
            guarantee when a client will pay. The goal is to make the request accurate and easy to
            act on while keeping it consistent with the agreement you made.
          </p>

          <nav
            aria-label="In this article"
            className="my-12 rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8"
          >
            <h2 className="font-display text-2xl tracking-tight">In this article</h2>
            <ol className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
              {contents.map((item) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    className="font-semibold text-primary underline decoration-primary/30 underline-offset-4 transition-colors hover:text-primary/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <div className="space-y-12 text-base leading-8 sm:text-lg sm:leading-9">
            <section aria-labelledby="start-with-the-agreement">
              <h2
                id="start-with-the-agreement"
                className="font-display text-3xl leading-tight tracking-tight sm:text-4xl"
              >
                Start with the agreement
              </h2>
              <p className="mt-5">
                An invoice should reflect what you and the client already agreed to—not introduce a
                surprise scope or charge. Before writing, gather the client name, project or service
                address, invoice number, dates, agreed price, and any estimate or purchase order
                reference that belongs on the document.
              </p>
              <p className="mt-5">
                If the work changed, note the approved change or additional service in plain
                language. When a client can connect the invoice to the original scope, a project
                milestone, or a completed visit, it is easier to review than a total with no
                context.
              </p>
            </section>

            <section aria-labelledby="itemize-work-and-amounts">
              <h2
                id="itemize-work-and-amounts"
                className="font-display text-3xl leading-tight tracking-tight sm:text-4xl"
              >
                Itemize the work and amounts
              </h2>
              <p className="mt-5">
                Give each service, product, expense, or project phase its own line when it helps the
                client understand the total. A useful description says what was delivered and, when
                relevant, where, when, or for which phase. Include the quantity or hours, rate, and
                line amount so the math is visible.
              </p>
              <div className="mt-6 overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
                <p className="border-b border-border px-5 py-4 text-sm font-semibold text-primary sm:px-6">
                  Sample line items — replace these with your agreed scope and prices
                </p>
                <ul className="divide-y divide-border">
                  <li className="flex flex-col gap-1 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-6">
                    <span className="font-semibold text-card-foreground">Homepage copy edit</span>
                    <span className="text-sm text-muted-foreground">
                      3 hours × $85.00 = $255.00
                    </span>
                  </li>
                  <li className="flex flex-col gap-1 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-6">
                    <span className="font-semibold text-card-foreground">Project materials</span>
                    <span className="text-sm text-muted-foreground">
                      1 allowance × $42.00 = $42.00
                    </span>
                  </li>
                  <li className="flex flex-col gap-1 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-6">
                    <span className="font-semibold text-card-foreground">
                      Approved extra revision
                    </span>
                    <span className="text-sm text-muted-foreground">
                      1 revision × $60.00 = $60.00
                    </span>
                  </li>
                </ul>
              </div>
              <p className="mt-6">
                “Services” or “project work” may be too broad on its own. For trade work, a{' '}
                <Link
                  href="/invoice-template/lawn-care"
                  className="font-semibold text-primary underline decoration-primary/30 underline-offset-4 transition-colors hover:text-primary/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  lawn care invoice template
                </Link>{' '}
                can help you separate recurring visits, cleanups, materials, and approved add-ons.
                Use the sample entries as a structure, not as a claim about your own pricing.
              </p>
            </section>

            <section aria-labelledby="make-the-due-date-explicit">
              <h2
                id="make-the-due-date-explicit"
                className="font-display text-3xl leading-tight tracking-tight sm:text-4xl"
              >
                Make the due date explicit
              </h2>
              <p className="mt-5">
                Show the invoice date and the calendar date payment is due. If your agreement uses a
                term such as “due on receipt,” Net 7, or Net 15, include the term and the resulting
                date so the client does not have to calculate it. Use the term you actually agreed
                to; do not silently change it when you send the invoice.
              </p>
              <p className="mt-5">
                For recurring services, state the visits or billing period covered. For a milestone
                invoice, label the stage and say whether it is a deposit, progress payment, or final
                balance. A{' '}
                <Link
                  href="/invoice-template/cleaning"
                  className="font-semibold text-primary underline decoration-primary/30 underline-offset-4 transition-colors hover:text-primary/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  cleaning invoice template
                </Link>{' '}
                shows how service dates, recurring work, and agreed extras can be kept distinct.
              </p>
            </section>

            <section aria-labelledby="payment-instructions">
              <h2
                id="payment-instructions"
                className="font-display text-3xl leading-tight tracking-tight sm:text-4xl"
              >
                Give clear payment instructions
              </h2>
              <p className="mt-5">
                Tell the client which payment methods you accept and the exact next step for each
                one. Depending on your agreement, that might be a payment link, bank-transfer
                details, a check payee name, or an account handle. Include the amount to send and
                the invoice number or reference to include when it matters to your records.
              </p>
              <ul className="mt-6 space-y-3 rounded-3xl bg-secondary/60 p-6 sm:p-8">
                <li>
                  <strong>Method:</strong> name each accepted option instead of saying only “pay
                  online.”
                </li>
                <li>
                  <strong>Recipient:</strong> provide the exact link, account, address, or payee
                  details the client should use.
                </li>
                <li>
                  <strong>Reference:</strong> say whether the invoice number should be included.
                </li>
                <li>
                  <strong>Terms:</strong> repeat the agreed due date and any relevant instructions
                  from your contract.
                </li>
              </ul>
              <p className="mt-6">
                Keep provider-specific fees, limits, processing times, and account requirements
                qualified. They can change by provider, account, payment type, or agreement. A clear
                instruction helps a client know what to do; it does not guarantee that a payment
                will be completed or settled on a particular schedule.
              </p>
            </section>

            <section aria-labelledby="review-before-sending">
              <h2
                id="review-before-sending"
                className="font-display text-3xl leading-tight tracking-tight sm:text-4xl"
              >
                Review before you send
              </h2>
              <p className="mt-5">
                Read the invoice once from the client’s point of view. Confirm that the names,
                dates, line descriptions, quantities, rates, tax or adjustments, and total match
                your records and agreement. Check that the due date and payment instructions are
                easy to find, and open the finished PDF if you created one.
              </p>
              <ul className="mt-6 space-y-3">
                <li>□ Each charge has a useful description and a visible amount.</li>
                <li>□ The line totals, subtotal, applicable tax, and final amount agree.</li>
                <li>□ The agreed due date and payment terms are stated plainly.</li>
                <li>□ The client can see exactly how and where to pay.</li>
              </ul>
              <p className="mt-6">
                When you are ready, use PaidQuick to{' '}
                <Link
                  href="/invoice"
                  className="font-semibold text-primary underline decoration-primary/30 underline-offset-4 transition-colors hover:text-primary/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  create an invoice
                </Link>{' '}
                with your actual client, work, amount, due date, and payment details.
              </p>
            </section>
          </div>

          <footer className="mt-16 rounded-3xl bg-primary p-8 text-primary-foreground sm:mt-20 sm:p-12">
            <h2 className="font-display text-3xl leading-tight tracking-tight sm:text-4xl">
              Put the guidance into your next invoice
            </h2>
            <p className="mt-4 max-w-2xl text-base leading-7 text-primary-foreground/85 sm:text-lg">
              Add the agreed work, clear amounts, due date, terms, and payment instructions in one
              document your client can review.
            </p>
            <Link
              href="/invoice"
              className="mt-7 inline-flex rounded-full bg-background px-6 py-3 font-semibold text-foreground transition-colors hover:bg-background/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-primary"
            >
              Create an invoice
            </Link>
          </footer>
        </div>
      </article>
    </main>
  );
}
