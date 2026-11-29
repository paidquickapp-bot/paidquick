// @polsia:user-owned — public PaidQuick editorial index.
import type { Metadata } from 'next';
import Link from 'next/link';
import { BreadcrumbJsonLd } from '@/components/custom/seo/structured-data';
import { seoMetadata } from '@/lib/seo';

const articleTitle = 'How to Create an Invoice for a Service Job (Free Template + Example)';
const articleDescription =
  'Step by step, with a worked $680 handyman example, how to show a deposit, and templates for your trade.';
const articlePath = '/blog/how-to-create-an-invoice';
const budgetArticleTitle = 'How to Create a Monthly Budget as a Freelancer';
const budgetArticleDescription =
  'A simple method for U.S. freelancers to plan expected income, fixed costs, and flexible expenses.';
const budgetArticlePath = '/blog/freelancer-monthly-budget';
const paymentAppsArticleTitle = 'How to get clients to pay you with Venmo, Cash App or Zelle';
const paymentAppsArticleDescription =
  'A practical guide to adding Venmo, Cash App, or Zelle to a clear payment request while keeping records and expectations easy to follow.';
const paymentAppsArticlePath = '/blog/get-clients-to-pay-with-venmo-cash-app-or-zelle';
const invoiceFasterArticleTitle = '3 things every invoice needs to get paid faster.';
const invoiceFasterArticleDescription =
  'Three practical invoice details that help freelancers and small service providers make a payment request easier to review and act on.';
const invoiceFasterArticlePath = '/blog/3-things-every-invoice-needs-to-get-paid-faster';
const paymentClarityArticleTitle = 'How to Write an Invoice That Makes Payment Clear';
const paymentClarityArticleDescription =
  'A practical guide to useful line items, explicit due dates, agreed terms, and payment instructions clients can follow.';
const paymentClarityArticlePath = '/blog/how-to-write-an-invoice-that-makes-payment-clear';
const contractorInvoiceArticleTitle =
  'Contractor Invoice Essentials: What to Include on Every Invoice';
const contractorInvoiceArticleDescription =
  'A practical contractor invoice checklist covering business and client details, labor, materials, adjustments, and final totals.';
const contractorInvoiceArticlePath = '/blog/contractor-invoice-essentials';

const newArticles = [
  {
    kind: 'Payment guide',
    title: 'How to Write a Payment Reminder for an Unpaid Invoice (Free Messages to Copy)',
    description:
      'When to follow up, plus friendly, firm and final-notice messages to copy in English and Spanish.',
    path: '/blog/how-to-write-a-payment-reminder-message',
    cta: 'Copy a reminder',
  },
  {
    kind: 'Payment guide',
    title: 'How to Show a Deposit on an Invoice (and the Balance Still Owed)',
    description:
      'Show the full price, the deposit already paid and the balance due on one clear invoice, with a worked $340 example.',
    path: '/blog/how-to-show-a-deposit-on-an-invoice',
    cta: 'See the example invoice',
  },
  {
    kind: 'Payment guide',
    title: 'Zelle vs Venmo vs Cash App vs PayPal: What Each One Costs a Small Business',
    description:
      'The fee you pay to receive a client payment with each option, a worked $250 example, and what to put on your invoice.',
    path: '/blog/zelle-vs-venmo-vs-cash-app-vs-paypal-fees',
    cta: 'Compare the fees',
  },
  {
    kind: 'Lawn care guide',
    title: 'How Much to Charge for Lawn Mowing (and How to Invoice It)',
    description:
      'Work out a lawn mowing price from your own costs and time, set a minimum per stop, and send an invoice customers pay quickly.',
    path: '/blog/how-much-to-charge-for-lawn-mowing',
    cta: 'Read the lawn pricing guide',
  },
  {
    kind: 'Payment guide',
    title: 'How to Ask a Client for a Deposit Before You Start',
    description:
      'When a deposit makes sense, how to decide the amount, what to say, and how to show it on the final invoice.',
    path: '/blog/how-to-ask-a-client-for-a-deposit',
    cta: 'Read the deposit guide',
  },
  {
    kind: 'Payment guide',
    title: 'How to Get Paid With Zelle, Venmo or Cash App Without the Awkward Follow-Up',
    description:
      'Set expectations before the job, make paying take one minute, and follow up on a schedule so you never have to chase.',
    path: '/blog/get-paid-with-zelle-venmo-cash-app',
    cta: 'Read the follow-up guide',
  },
] as const;

export const metadata: Metadata = seoMetadata({
  title: 'PaidQuick Blog',
  description:
    'Practical budgeting and invoicing guides for freelancers and small service providers.',
  path: '/blog',
});

export default function BlogPage() {
  return (
    <main className="blog-page bg-background text-foreground">
      <BreadcrumbJsonLd
        items={[
          { name: 'Home', path: '/' },
          { name: 'Blog', path: '/blog' },
        ]}
      />
      <section className="mx-auto max-w-5xl px-5 py-16 sm:px-8 sm:py-24">
        <header className="mx-auto max-w-3xl text-center">
          <p className="mb-5 text-xs font-bold uppercase tracking-[0.2em] text-primary">
            PaidQuick blog
          </p>
          <h1 className="font-display text-4xl leading-[1.05] tracking-tight sm:text-6xl">
            Practical Guidance For Making Freelancer Admin Feel Clearer And Easier
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-muted-foreground sm:text-xl">
            Straightforward help for freelancers and small service providers who want to keep the
            admin light.
          </p>
        </header>

        <div className="mx-auto mt-8 max-w-3xl rounded-2xl border border-border bg-card p-5 text-sm leading-6 sm:p-6">
          <p className="text-muted-foreground">
            Looking for a trade-specific invoice starting point?
          </p>
          <div className="mt-2 flex flex-wrap gap-x-6 gap-y-2">
            <Link
              href="/invoice-templates"
              className="inline-flex font-semibold text-primary underline-offset-4 hover:underline"
            >
              Browse all invoice templates
            </Link>
            <Link
              href="/for"
              className="inline-flex font-semibold text-primary underline-offset-4 hover:underline"
            >
              Invoice apps by trade
            </Link>
          </div>
        </div>

        <div className="mx-auto mt-12 max-w-3xl space-y-6">
          {newArticles.map((article) => (
            <article
              key={article.path}
              className="rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-10"
            >
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">
                {article.kind}
              </p>
              <h2 className="mt-4 font-display text-3xl leading-tight tracking-tight sm:text-4xl">
                {article.title}
              </h2>
              <p className="mt-5 text-base leading-8 text-muted-foreground sm:text-lg">
                {article.description}
              </p>
              <Link
                href={article.path}
                className="mt-7 inline-flex rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                {article.cta}
              </Link>
            </article>
          ))}
          <article className="rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-10">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">
              Invoice guide
            </p>
            <h2 className="mt-4 font-display text-3xl leading-tight tracking-tight sm:text-4xl">
              {articleTitle}
            </h2>
            <p className="mt-5 text-base leading-8 text-muted-foreground sm:text-lg">
              {articleDescription}
            </p>
            <Link
              href={articlePath}
              className="mt-7 inline-flex rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              Read the invoice guide
            </Link>
          </article>
          <article className="rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-10">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">
              Budgeting guide
            </p>
            <h2 className="mt-4 font-display text-3xl leading-tight tracking-tight sm:text-4xl">
              {budgetArticleTitle}
            </h2>
            <p className="mt-5 text-base leading-8 text-muted-foreground sm:text-lg">
              {budgetArticleDescription}
            </p>
            <Link
              href={budgetArticlePath}
              className="mt-7 inline-flex rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              Read the budgeting guide
            </Link>
          </article>
          <article className="rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-10">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">
              Payment guide
            </p>
            <h2 className="mt-4 font-display text-3xl leading-tight tracking-tight sm:text-4xl">
              {paymentAppsArticleTitle}
            </h2>
            <p className="mt-5 text-base leading-8 text-muted-foreground sm:text-lg">
              {paymentAppsArticleDescription}
            </p>
            <Link
              href={paymentAppsArticlePath}
              className="mt-7 inline-flex rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              Read the payment guide
            </Link>
          </article>
          <article className="rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-10">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">
              Invoice guide
            </p>
            <h2 className="mt-4 font-display text-3xl leading-tight tracking-tight sm:text-4xl">
              {invoiceFasterArticleTitle}
            </h2>
            <p className="mt-5 text-base leading-8 text-muted-foreground sm:text-lg">
              {invoiceFasterArticleDescription}
            </p>
            <Link
              href={invoiceFasterArticlePath}
              className="mt-7 inline-flex rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              Read the invoice checklist
            </Link>
          </article>
          <article className="rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-10">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">
              Writing guide
            </p>
            <h2 className="mt-4 font-display text-3xl leading-tight tracking-tight sm:text-4xl">
              {paymentClarityArticleTitle}
            </h2>
            <p className="mt-5 text-base leading-8 text-muted-foreground sm:text-lg">
              {paymentClarityArticleDescription}
            </p>
            <Link
              href={paymentClarityArticlePath}
              className="mt-7 inline-flex rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              Read the writing guide
            </Link>
          </article>
          <article className="rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-10">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">
              Contractor guide
            </p>
            <h2 className="mt-4 font-display text-3xl leading-tight tracking-tight sm:text-4xl">
              {contractorInvoiceArticleTitle}
            </h2>
            <p className="mt-5 text-base leading-8 text-muted-foreground sm:text-lg">
              {contractorInvoiceArticleDescription}
            </p>
            <Link
              href={contractorInvoiceArticlePath}
              className="mt-7 inline-flex rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              Read the contractor guide
            </Link>
          </article>
        </div>
      </section>
    </main>
  );
}
