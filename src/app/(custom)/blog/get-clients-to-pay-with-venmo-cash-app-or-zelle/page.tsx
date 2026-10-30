// @polsia:user-owned — public PaidQuick editorial article.
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArticleStructuredData } from '@/components/custom/seo/structured-data';
import { seoMetadata } from '@/lib/seo';

const articleTitle = 'How to get clients to pay you with Venmo, Cash App or Zelle';
const articleDescription =
  'A practical guide to adding Venmo, Cash App, or Zelle to a clear payment request while keeping records and expectations easy to follow.';
const articlePath = '/blog/get-clients-to-pay-with-venmo-cash-app-or-zelle';

export const metadata: Metadata = seoMetadata({
  title: articleTitle,
  description: articleDescription,
  path: articlePath,
  type: 'article',
});

const contents = [
  { label: 'Agree on the payment method first', id: 'agree-first' },
  { label: 'Put the payment details on the invoice', id: 'payment-details' },
  { label: 'Use the right account and recipient', id: 'right-recipient' },
  { label: 'Confirm payment safely', id: 'confirm-safely' },
  { label: 'Keep a simple payment record', id: 'keep-a-record' },
];

export default function PaymentAppsGuidePage() {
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
            PaidQuick payment guide
          </p>
          <h1 className="font-display text-4xl leading-[1.05] tracking-tight sm:text-6xl">
            {articleTitle}
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-muted-foreground sm:text-xl">
            A practical way to offer familiar payment apps without losing track of the invoice,
            amount, or confirmation.
          </p>
        </header>

        <div className="mx-auto mt-12 max-w-3xl">
          <p className="text-lg leading-8 sm:text-xl sm:leading-9">
            Venmo, Cash App, and Zelle can be useful options when a client already uses one of them.
            They are payment methods, not a replacement for a clear invoice or an agreement about
            the work. The smoothest process is to put the same amount and payment instructions in
            writing, then verify the payment in the provider account you control.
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
            <section aria-labelledby="agree-first">
              <h2
                id="agree-first"
                className="font-display text-3xl leading-tight tracking-tight sm:text-4xl"
              >
                Agree on the payment method first
              </h2>
              <p className="mt-5">
                Before you finish the job, ask which payment method your client prefers and whether
                their business has any payment or vendor requirements. If you accept Venmo, Cash
                App, or Zelle, give the client the exact account name, handle, or email address to
                use. Do not assume that a similar-looking name belongs to you.
              </p>
              <p className="mt-5">
                Also agree on the amount and timing. A payment app does not decide your scope, due
                date, late-payment terms, or refund policy. Those details should come from your
                agreement with the client and appear consistently on the invoice.
              </p>
            </section>

            <section aria-labelledby="payment-details">
              <h2
                id="payment-details"
                className="font-display text-3xl leading-tight tracking-tight sm:text-4xl"
              >
                Put the payment details on the invoice
              </h2>
              <p className="mt-5">
                Write the payment instructions where the client is already looking. Name the
                accepted app, provide the exact recipient details, state the amount due, and tell
                the client what reference to include, such as the invoice number. If you accept more
                than one option, label each one clearly instead of putting several usernames in an
                unstructured paragraph.
              </p>
              <p className="mt-5">
                A trade-specific template can make the rest of the invoice easier to scan. For
                example, a{' '}
                <Link
                  href="/invoice-template/lawn-care"
                  className="font-semibold text-primary underline decoration-primary/30 underline-offset-4 transition-colors hover:text-primary/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  lawn-care invoice template
                </Link>{' '}
                gives you a starting point for describing recurring visits, cleanups, or add-on work
                before you add your payment instructions.
              </p>
            </section>

            <section aria-labelledby="right-recipient">
              <h2
                id="right-recipient"
                className="font-display text-3xl leading-tight tracking-tight sm:text-4xl"
              >
                Use the right account and recipient
              </h2>
              <p className="mt-5">
                Check the recipient details before sending them. Your client should be able to
                compare what you wrote on the invoice with the recipient shown in their payment
                screen. Keep your business and personal records separate when your accounting
                process requires it, and follow the provider’s current account rules.
              </p>
              <p className="mt-5">
                Venmo, Cash App, or Zelle may charge their own fees depending on the payment type,
                account, and current terms. Check the relevant provider terms before you promise how
                much you will receive or decide whether a client should use a different method. No
                PaidQuick fees.
              </p>
            </section>

            <section aria-labelledby="confirm-safely">
              <h2
                id="confirm-safely"
                className="font-display text-3xl leading-tight tracking-tight sm:text-4xl"
              >
                Confirm payment safely
              </h2>
              <p className="mt-5">
                Do not mark an invoice paid from a screenshot, email, or message alone. Sign in to
                the payment account you expect to receive the money in and look for the transaction
                there. Match the sender, amount, and reference to your invoice. If the transaction
                is pending, reversed, disputed, or missing, treat the invoice as unpaid until the
                provider shows a completed payment and you understand the status.
              </p>
              <p className="mt-5">
                Be careful with overpayment requests and messages asking you to send money back to a
                different account. Pause and verify through the provider’s own app or support
                process before returning funds or releasing additional work.
              </p>
            </section>

            <section aria-labelledby="keep-a-record">
              <h2
                id="keep-a-record"
                className="font-display text-3xl leading-tight tracking-tight sm:text-4xl"
              >
                Keep a simple payment record
              </h2>
              <p className="mt-5">
                When a payment is confirmed, record the date, amount, invoice number, payment
                method, and any provider reference you need for your own records. Save the invoice
                and confirmation according to your normal bookkeeping process. If the app does not
                give you a reference that is useful later, your invoice number can still connect the
                payment to the work.
              </p>
              <p className="mt-5">
                A{' '}
                <Link
                  href="/invoice-template/cleaning"
                  className="font-semibold text-primary underline decoration-primary/30 underline-offset-4 transition-colors hover:text-primary/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  cleaning invoice template
                </Link>{' '}
                is another useful starting point when you want recurring services and one-time
                extras to be easy for a client to distinguish.
              </p>
            </section>
          </div>

          <footer className="mt-16 rounded-3xl bg-primary p-8 text-primary-foreground sm:mt-20 sm:p-12">
            <h2 className="font-display text-3xl leading-tight tracking-tight sm:text-4xl">
              Make the payment request easy to follow
            </h2>
            <p className="mt-4 max-w-2xl text-base leading-7 text-primary-foreground/85 sm:text-lg">
              Put the agreed amount, due date, work details, and payment instructions in one clear
              document before you send it.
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
