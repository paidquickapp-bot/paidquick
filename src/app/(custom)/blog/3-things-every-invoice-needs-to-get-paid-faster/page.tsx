// @polsia:user-owned — public PaidQuick editorial article.
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArticleStructuredData } from '@/components/custom/seo/structured-data';
import { seoMetadata } from '@/lib/seo';

const articleTitle = '3 things every invoice needs to get paid faster.';
const articleDescription =
  'Three practical invoice details that help freelancers and small service providers make a payment request easier to review and act on.';
const articlePath = '/blog/3-things-every-invoice-needs-to-get-paid-faster';

export const metadata: Metadata = seoMetadata({
  title: articleTitle,
  description: articleDescription,
  path: articlePath,
  type: 'article',
});

const contents = [
  { label: '1. A clear identity and reference', id: 'identity-and-reference' },
  { label: '2. Specific work and correct math', id: 'specific-work-and-math' },
  { label: '3. A direct payment next step', id: 'payment-next-step' },
  { label: 'Review before you send', id: 'review-before-sending' },
];

export default function InvoiceFasterGuidePage() {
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
            PaidQuick invoice guide
          </p>
          <h1 className="font-display text-4xl leading-[1.05] tracking-tight sm:text-6xl">
            {articleTitle}
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-muted-foreground sm:text-xl">
            Use this short checklist to make the amount, work, and next payment step easier for a
            client to review.
          </p>
        </header>

        <div className="mx-auto mt-12 max-w-3xl">
          <p className="text-lg leading-8 sm:text-xl sm:leading-9">
            An invoice cannot control when a client pays, but it can remove avoidable questions. For
            freelancers and small service providers, a useful invoice gives the client enough
            context to approve the work, check the total, and understand what to do next. Start with
            these three essentials, then review the finished document against your agreement.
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
            <section aria-labelledby="identity-and-reference">
              <h2
                id="identity-and-reference"
                className="font-display text-3xl leading-tight tracking-tight sm:text-4xl"
              >
                1. A clear identity and reference
              </h2>
              <p className="mt-5">
                Begin with the information that tells the client exactly whose invoice they are
                reviewing. Include your name or business name, a contact method, and the client’s
                name or business name. Add a unique invoice number so both of you can refer to the
                same document in a message, payment record, or follow-up.
              </p>
              <p className="mt-5">
                Show the issue date and a clear due date. If you and the client agreed on a term
                such as payment on receipt or payment within a certain number of days, make the due
                date match that agreement. A date is easier to act on than a vague instruction such
                as “please pay soon.”
              </p>
            </section>

            <section aria-labelledby="specific-work-and-math">
              <h2
                id="specific-work-and-math"
                className="font-display text-3xl leading-tight tracking-tight sm:text-4xl"
              >
                2. Specific work and correct math
              </h2>
              <p className="mt-5">
                Describe what you delivered in plain language. Break separate services, products,
                phases, or expenses into their own line items. Include quantities or hours and the
                rate when those details apply. “Project work” may be too broad on its own; a short
                description of the actual deliverable gives the client a better way to compare the
                invoice with the agreed scope.
              </p>
              <p className="mt-5">
                Check the line totals, subtotal, applicable tax, adjustments, and final amount. Tax
                rules and required charges depend on your situation, so use the figures and labels
                that apply to your work and get professional advice when you need tax guidance. The
                amount at the top, the amount in the payment instructions, and the amount you
                request should agree.
              </p>
              <p className="mt-5">
                A{' '}
                <Link
                  href="/invoice-template/painting"
                  className="font-semibold text-primary underline decoration-primary/30 underline-offset-4 transition-colors hover:text-primary/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  painting invoice template
                </Link>{' '}
                can help you organize labor, materials, preparation, and additional work into
                separate lines before you replace the sample details with your own records.
              </p>
            </section>

            <section aria-labelledby="payment-next-step">
              <h2
                id="payment-next-step"
                className="font-display text-3xl leading-tight tracking-tight sm:text-4xl"
              >
                3. A direct payment next step
              </h2>
              <p className="mt-5">
                Tell the client how to pay in the same document as the amount due. Provide the
                payment method or methods you actually accept and the exact details they need, such
                as a payment link, account handle, bank instructions, or check-payee name. If a
                payment method has special instructions, keep them short and place them near the
                total.
              </p>
              <p className="mt-5">
                Set expectations without making promises you cannot support. State the due date, any
                terms you agreed to, and what reference the client should include. Do not call an
                invoice paid until your own records or payment account confirm it. A payment
                instruction is a next step for the client, not proof that money has arrived.
              </p>
              <p className="mt-5">
                No PaidQuick fees. Venmo, Cash App, or Zelle may charge their own fees depending on
                the payment type, account, and current terms, so check those terms before you
                describe the amount the client should send or the amount you expect to receive.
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
                Read the invoice once from the client’s point of view. Can they identify the work,
                see how the total was calculated, find the due date, and start payment without
                asking you for missing information? Confirm the recipient details and open the final
                PDF or link so you know the version you sent is readable.
              </p>
              <ul className="mt-6 space-y-3 rounded-3xl bg-secondary/60 p-6 sm:p-8">
                <li>□ Names and contact details are correct.</li>
                <li>□ The invoice number, issue date, and due date are visible.</li>
                <li>□ Line items, quantities, rates, taxes, and totals agree.</li>
                <li>□ Payment instructions match the method you accept.</li>
                <li>□ The client knows where to ask a question about the work or amount.</li>
              </ul>
              <p className="mt-6">
                For recurring service work, keep your invoice structure consistent while updating
                the dates, scope, and amounts for each job. A{' '}
                <Link
                  href="/invoice-template/pressure-washing"
                  className="font-semibold text-primary underline decoration-primary/30 underline-offset-4 transition-colors hover:text-primary/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  pressure-washing invoice template
                </Link>{' '}
                offers another practical layout to adapt for service calls, add-ons, and agreed
                materials.
              </p>
            </section>
          </div>

          <footer className="mt-16 rounded-3xl bg-primary p-8 text-primary-foreground sm:mt-20 sm:p-12">
            <h2 className="font-display text-3xl leading-tight tracking-tight sm:text-4xl">
              Put the checklist into a clear invoice
            </h2>
            <p className="mt-4 max-w-2xl text-base leading-7 text-primary-foreground/85 sm:text-lg">
              Add the work, dates, totals, and payment instructions your client needs to review the
              request.
            </p>
            <Link
              href="/invoice"
              className="mt-7 inline-flex rounded-full bg-background px-6 py-3 font-semibold text-foreground transition-colors hover:bg-background/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-primary"
            >
              Create your free invoice
            </Link>
          </footer>
        </div>
      </article>
    </main>
  );
}
