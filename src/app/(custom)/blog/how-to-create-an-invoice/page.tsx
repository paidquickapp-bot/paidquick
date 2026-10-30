// @polsia:user-owned — public PaidQuick editorial article.
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArticleStructuredData } from '@/components/custom/seo/structured-data';
import { seoMetadata } from '@/lib/seo';

const articleTitle = 'How to Create an Invoice (Free Template)';
const articleDescription =
  'A practical guide for freelancers and small service providers to create, review, send, and follow up on a clear invoice.';
const articlePath = '/blog/how-to-create-an-invoice';

export const metadata: Metadata = seoMetadata({
  title: articleTitle,
  description: articleDescription,
  path: articlePath,
  type: 'article',
});

const contents = [
  { label: 'What an invoice does', id: 'what-an-invoice-does' },
  { label: 'What to include', id: 'what-to-include' },
  { label: 'How to create an invoice', id: 'how-to-create' },
  { label: 'Review and send it', id: 'review-and-send' },
  { label: 'Follow up on payment', id: 'follow-up' },
  { label: 'Common invoice mistakes', id: 'common-mistakes' },
];

export default function InvoiceGuidePage() {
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
            Learn the essentials of a clear invoice. No account is needed to start with PaidQuick;
            after email verification, your PDF is emailed to you. Free includes 3 invoice PDFs per
            month.
          </p>
          <Link
            href="/invoice"
            className="mt-8 inline-flex rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            Create your free invoice
          </Link>
        </header>

        <div className="mx-auto mt-12 max-w-3xl">
          <p className="text-lg leading-8 sm:text-xl sm:leading-9">
            An invoice is a clear record of the work you did and the payment you are asking for. A
            good one gives your client the details they need to understand the charge and pay it on
            time. You can create one from scratch or start with a template, as long as the finished
            document is accurate and easy to follow.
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
            <section aria-labelledby="what-an-invoice-does">
              <h2
                id="what-an-invoice-does"
                className="font-display text-3xl leading-tight tracking-tight sm:text-4xl"
              >
                What an invoice does
              </h2>
              <p className="mt-5">
                An invoice connects a completed piece of work with a specific payment request. It
                tells your client who provided the work, what was delivered, how the amount was
                calculated, and when payment is expected. That clarity helps both sides keep the
                same record of the project.
              </p>
              <p className="mt-5">
                For a freelancer or small service provider, an invoice does not need to be
                complicated. It needs to be complete, consistent, and specific enough that a client
                can review it without guessing.
              </p>
            </section>

            <section aria-labelledby="what-to-include">
              <h2
                id="what-to-include"
                className="font-display text-3xl leading-tight tracking-tight sm:text-4xl"
              >
                What to include on an invoice
              </h2>
              <p className="mt-5">
                Before you write the invoice, gather the details below. The exact tax and payment
                information you need can depend on your situation, so include what applies to your
                work and client.
              </p>
              <ul className="mt-6 space-y-4 rounded-3xl bg-secondary/60 p-6 sm:p-8">
                <li>
                  <strong>Seller details:</strong> your name or business name and a way for the
                  client to contact you.
                </li>
                <li>
                  <strong>Client details:</strong> the client’s name or business name and contact
                  details.
                </li>
                <li>
                  <strong>Invoice number:</strong> a unique identifier you can use when discussing
                  this invoice.
                </li>
                <li>
                  <strong>Issue and due dates:</strong> when the invoice was created and when you
                  expect payment.
                </li>
                <li>
                  <strong>Itemized work:</strong> a plain-language description of each service,
                  product, or project milestone.
                </li>
                <li>
                  <strong>Quantity and rate:</strong> the number of units or hours and the price for
                  each.
                </li>
                <li>
                  <strong>Tax, where applicable:</strong> show any amount you are required to add
                  and label it clearly.
                </li>
                <li>
                  <strong>Total:</strong> the amount due, with the math checked.
                </li>
                <li>
                  <strong>Payment instructions:</strong> how the client should pay and any useful
                  reference to include.
                </li>
              </ul>
            </section>

            <section aria-labelledby="how-to-create">
              <h2
                id="how-to-create"
                className="font-display text-3xl leading-tight tracking-tight sm:text-4xl"
              >
                How to create an invoice
              </h2>
              <ol className="mt-6 space-y-8">
                <li className="flex gap-4">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary font-bold text-primary-foreground">
                    1
                  </span>
                  <div>
                    <h3 className="font-display text-2xl leading-tight">
                      Start with the parties and identifier
                    </h3>
                    <p className="mt-2">
                      Add your seller details, your client’s details, and a unique invoice number.
                      Use the same name and contact information your client will recognize.
                    </p>
                  </div>
                </li>
                <li className="flex gap-4">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary font-bold text-primary-foreground">
                    2
                  </span>
                  <div>
                    <h3 className="font-display text-2xl leading-tight">
                      Describe the work clearly
                    </h3>
                    <p className="mt-2">
                      List each service or item separately. Include the quantity or hours and the
                      rate so the client can see how each line total was reached.
                    </p>
                  </div>
                </li>
                <li className="flex gap-4">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary font-bold text-primary-foreground">
                    3
                  </span>
                  <div>
                    <h3 className="font-display text-2xl leading-tight">
                      Set the dates and payment terms
                    </h3>
                    <p className="mt-2">
                      Show the issue date and a clear due date. If you use a payment term such as
                      “due on receipt” or a set number of days, write it in plain language and make
                      sure it matches the due date.
                    </p>
                  </div>
                </li>
                <li className="flex gap-4">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary font-bold text-primary-foreground">
                    4
                  </span>
                  <div>
                    <h3 className="font-display text-2xl leading-tight">
                      Add the total and payment instructions
                    </h3>
                    <p className="mt-2">
                      Check the subtotal, any applicable tax, and the final total. Tell your client
                      how to pay and what information to include with the payment.
                    </p>
                  </div>
                </li>
              </ol>
            </section>

            <section aria-labelledby="review-and-send">
              <h2
                id="review-and-send"
                className="font-display text-3xl leading-tight tracking-tight sm:text-4xl"
              >
                Review and send your invoice
              </h2>
              <p className="mt-5">
                Before sending, read the invoice as if you were the client. Confirm the names,
                dates, invoice number, line items, rates, tax, and total. Open the PDF if you
                created one and make sure no text is clipped or missing.
              </p>
              <ul className="mt-6 space-y-3">
                <li>□ The client can tell who sent the invoice and what it is for.</li>
                <li>□ Every line item has a useful description and a visible amount.</li>
                <li>□ The calculations, tax, and total agree with one another.</li>
                <li>□ The due date and payment method are easy to find.</li>
              </ul>
              <p className="mt-6">
                PaidQuick provides three invoice templates. No account is needed; after you verify
                your email address, PaidQuick emails your invoice PDF. The Free plan includes 3
                invoice PDFs per month. When your details are ready,{' '}
                <Link
                  href="/invoice"
                  className="font-semibold text-primary underline decoration-primary/30 underline-offset-4 transition-colors hover:text-primary/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  create your free invoice
                </Link>{' '}
                and choose the layout that fits your work.
              </p>
            </section>

            <section aria-labelledby="follow-up">
              <h2
                id="follow-up"
                className="font-display text-3xl leading-tight tracking-tight sm:text-4xl"
              >
                Follow up on payment
              </h2>
              <p className="mt-5">
                Keep a note of when you sent the invoice and check the due date you listed. If the
                date passes without payment, send a short, professional reminder that includes the
                invoice number, amount, original due date, and a copy or link to the invoice.
              </p>
              <p className="mt-5">
                Keep the tone factual and give the client a simple way to confirm the status. For
                future work, agree on the payment timing before you begin and use the same terms on
                the invoice so there is less room for confusion.
              </p>
            </section>

            <section aria-labelledby="common-mistakes">
              <h2
                id="common-mistakes"
                className="font-display text-3xl leading-tight tracking-tight sm:text-4xl"
              >
                Common invoice mistakes to avoid
              </h2>
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <article className="rounded-2xl border border-border bg-card p-5 shadow-sm">
                  <h3 className="font-display text-xl">Missing identifiers</h3>
                  <p className="mt-2 text-base leading-7">
                    Without an invoice number or clear names, it is harder to find the right record
                    later.
                  </p>
                </article>
                <article className="rounded-2xl border border-border bg-card p-5 shadow-sm">
                  <h3 className="font-display text-xl">Vague line items</h3>
                  <p className="mt-2 text-base leading-7">
                    “Services” alone does not explain what was delivered. Name the work and show the
                    quantity and rate.
                  </p>
                </article>
                <article className="rounded-2xl border border-border bg-card p-5 shadow-sm">
                  <h3 className="font-display text-xl">Inconsistent totals</h3>
                  <p className="mt-2 text-base leading-7">
                    Recheck each line, subtotal, tax amount, and final total before you send the
                    PDF.
                  </p>
                </article>
                <article className="rounded-2xl border border-border bg-card p-5 shadow-sm">
                  <h3 className="font-display text-xl">Unclear due dates</h3>
                  <p className="mt-2 text-base leading-7">
                    A payment term without a date can leave both sides guessing. Show one clear due
                    date.
                  </p>
                </article>
              </div>
            </section>
          </div>

          <footer className="mt-16 rounded-3xl bg-primary p-8 text-primary-foreground sm:mt-20 sm:p-12">
            <h2 className="font-display text-3xl leading-tight tracking-tight sm:text-4xl">
              Ready to make the next invoice?
            </h2>
            <p className="mt-4 max-w-2xl text-base leading-7 text-primary-foreground/85 sm:text-lg">
              Create a clear invoice without an account. After email verification, PaidQuick emails
              your PDF. Free includes 3 invoice PDFs per month.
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
