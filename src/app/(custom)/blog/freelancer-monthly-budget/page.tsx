// @polsia:user-owned — public PaidQuick editorial article.
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArticleStructuredData } from '@/components/custom/seo/structured-data';
import { seoMetadata } from '@/lib/seo';

const articleTitle = 'How to Create a Monthly Budget as a Freelancer';
const articleDescription =
  'A simple monthly budgeting method for U.S. freelancers to plan expected income, fixed costs, and flexible expenses.';
const articlePath = '/blog/freelancer-monthly-budget';

export const metadata: Metadata = seoMetadata({
  title: articleTitle,
  description: articleDescription,
  path: articlePath,
  type: 'article',
});

const contents = [
  { label: 'Why a monthly budget helps', id: 'why-a-monthly-budget-helps' },
  { label: 'Start with the income you expect', id: 'start-with-expected-income' },
  { label: 'List fixed monthly expenses', id: 'list-fixed-monthly-expenses' },
  { label: 'Add flexible and irregular costs', id: 'add-flexible-irregular-costs' },
  { label: 'Build the month-by-month plan', id: 'build-the-month-by-month-plan' },
  { label: 'Review the plan as the month changes', id: 'review-as-the-month-changes' },
  { label: 'Common freelancer budgeting mistakes', id: 'common-budgeting-mistakes' },
];

export default function FreelancerMonthlyBudgetPage() {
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
            PaidQuick freelancer budgeting guide
          </p>
          <h1 className="font-display text-4xl leading-[1.05] tracking-tight sm:text-6xl">
            {articleTitle}
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-muted-foreground sm:text-xl">
            Learn a simple way to plan your monthly income and expenses, then use PaidQuick to map
            out the month without signing up.
          </p>
          <Link
            href="/budget"
            className="mt-8 inline-flex rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            Plan your month
          </Link>
        </header>

        <div className="mx-auto mt-12 max-w-3xl">
          <p className="text-lg leading-8 sm:text-xl sm:leading-9">
            A monthly budget is a planning record for the income and expenses you expect to have.
            For freelancers, it can put client work, business costs, and personal obligations in one
            place without pretending that every month will look the same. The goal is to make your
            current assumptions visible so you can adjust them as your plans change.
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
            <section aria-labelledby="why-a-monthly-budget-helps">
              <h2
                id="why-a-monthly-budget-helps"
                className="font-display text-3xl leading-tight tracking-tight sm:text-4xl"
              >
                Why a monthly budget helps
              </h2>
              <p className="mt-5">
                Freelance income can arrive at different times, while some expenses repeat every
                month. A budget gives you a place to write down what you expect, separate confirmed
                amounts from estimates, and see which entries may need another look.
              </p>
              <p className="mt-5">
                It is a planning tool, not a guarantee about what you will earn or spend. Use the
                records you have, label assumptions clearly, and leave room to update the plan when
                the facts change.
              </p>
            </section>

            <section aria-labelledby="start-with-expected-income">
              <h2
                id="start-with-expected-income"
                className="font-display text-3xl leading-tight tracking-tight sm:text-4xl"
              >
                Start with the income you expect
              </h2>
              <p className="mt-5">
                List the client payments and other relevant income you currently expect for the
                month. Tie each amount to actual work, an agreement, or an invoice you have on hand.
                If the timing or amount is not confirmed, mark it as an estimate instead of treating
                it as settled.
              </p>
              <p className="mt-5">
                When you need a clear payment request for client work, you can{' '}
                <Link
                  href="/invoice"
                  className="font-semibold text-primary underline decoration-primary/30 underline-offset-4 transition-colors hover:text-primary/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  create an invoice with PaidQuick
                </Link>{' '}
                and keep its timing visible in your plan. Creating an invoice does not forecast when
                a client will pay, so record the timing you actually know.
              </p>
            </section>

            <section aria-labelledby="list-fixed-monthly-expenses">
              <h2
                id="list-fixed-monthly-expenses"
                className="font-display text-3xl leading-tight tracking-tight sm:text-4xl"
              >
                List fixed monthly expenses
              </h2>
              <p className="mt-5">
                Write down recurring obligations and business costs that you expect to repeat. These
                might include software subscriptions, workspace costs, insurance, loan payments, or
                other regular bills that apply to your situation.
              </p>
              <p className="mt-5">
                Use your own statements, agreements, and records for the amounts. A general example
                is useful for understanding the category, but it should not replace the number you
                actually need to plan around.
              </p>
            </section>

            <section aria-labelledby="add-flexible-irregular-costs">
              <h2
                id="add-flexible-irregular-costs"
                className="font-display text-3xl leading-tight tracking-tight sm:text-4xl"
              >
                Add flexible and irregular costs
              </h2>
              <p className="mt-5">
                Give variable spending its own lines, such as supplies, travel, meals for work,
                contractor help, or costs that move with a project. Less-frequent expenses can sit
                on separate lines or in a reserve category so they are not easy to overlook.
              </p>
              <p className="mt-5">
                Taxes can be one category to plan for, but tax treatment depends on your situation.
                For tax-specific guidance, consult a qualified tax professional rather than relying
                on a general budgeting article.
              </p>
            </section>

            <section aria-labelledby="build-the-month-by-month-plan">
              <h2
                id="build-the-month-by-month-plan"
                className="font-display text-3xl leading-tight tracking-tight sm:text-4xl"
              >
                Build the month-by-month plan
              </h2>
              <ol className="mt-6 space-y-5 rounded-3xl bg-secondary/60 p-6 sm:p-8">
                <li>
                  <strong>1. Total planned income.</strong> Add the amounts you currently expect,
                  keeping estimates distinct from confirmed entries.
                </li>
                <li>
                  <strong>2. Subtract fixed costs.</strong> Account for the recurring expenses you
                  listed from your own records.
                </li>
                <li>
                  <strong>3. Subtract flexible and irregular allocations.</strong> Include variable
                  spending, reserves, and categories such as taxes that apply to your plan.
                </li>
                <li>
                  <strong>4. Note what remains.</strong> Treat the result as a planning estimate to
                  review, not a promise or a financial recommendation.
                </li>
              </ol>
              <p className="mt-6">
                You can{' '}
                <Link
                  href="/budget"
                  className="font-semibold text-primary underline decoration-primary/30 underline-offset-4 transition-colors hover:text-primary/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  plan your month with the free PaidQuick budget planner
                </Link>{' '}
                and enter the amounts that fit your own records.
              </p>
            </section>

            <section aria-labelledby="review-as-the-month-changes">
              <h2
                id="review-as-the-month-changes"
                className="font-display text-3xl leading-tight tracking-tight sm:text-4xl"
              >
                Review the plan as the month changes
              </h2>
              <p className="mt-5">
                Compare the plan with your actual transactions and update future entries when work,
                bills, or payment timing changes. Keep confirmed amounts, new estimates, and
                completed transactions distinguishable so the record remains easy to understand.
              </p>
              <p className="mt-5">
                There is no single review schedule that fits every freelancer. Revisit the plan
                whenever a meaningful change gives you information that should be reflected in the
                next version.
              </p>
            </section>

            <section aria-labelledby="common-budgeting-mistakes">
              <h2
                id="common-budgeting-mistakes"
                className="font-display text-3xl leading-tight tracking-tight sm:text-4xl"
              >
                Common freelancer budgeting mistakes
              </h2>
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <article className="rounded-2xl border border-border bg-card p-5 shadow-sm">
                  <h3 className="font-display text-xl">Forgetting irregular expenses</h3>
                  <p className="mt-2 text-base leading-7">
                    A cost that does not arrive every month can still belong in a reserve or future
                    planning line.
                  </p>
                </article>
                <article className="rounded-2xl border border-border bg-card p-5 shadow-sm">
                  <h3 className="font-display text-xl">Mixing estimates with confirmed amounts</h3>
                  <p className="mt-2 text-base leading-7">
                    Label uncertain income and expenses so a planning assumption is not mistaken for
                    a settled figure.
                  </p>
                </article>
                <article className="rounded-2xl border border-border bg-card p-5 shadow-sm">
                  <h3 className="font-display text-xl">Omitting invoice timing</h3>
                  <p className="mt-2 text-base leading-7">
                    The date you send an invoice and the date payment is expected can affect where
                    an entry belongs in your month.
                  </p>
                </article>
                <article className="rounded-2xl border border-border bg-card p-5 shadow-sm">
                  <h3 className="font-display text-xl">Never revisiting changed numbers</h3>
                  <p className="mt-2 text-base leading-7">
                    A plan becomes harder to use when new work, bills, or timing changes are left
                    out of the next version.
                  </p>
                </article>
              </div>
            </section>
          </div>

          <footer className="mt-16 rounded-3xl bg-primary p-8 text-primary-foreground sm:mt-20 sm:p-12">
            <h2 className="font-display text-3xl leading-tight tracking-tight sm:text-4xl">
              Ready to plan your month?
            </h2>
            <p className="mt-4 max-w-2xl text-base leading-7 text-primary-foreground/85 sm:text-lg">
              Add the income and expenses you are working with to create a simple monthly planning
              record. When you need to document client work, you can also{' '}
              <Link
                href="/invoice"
                className="font-semibold underline decoration-primary-foreground/40 underline-offset-4 transition-colors hover:text-primary-foreground/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-primary"
              >
                make a free invoice with PaidQuick
              </Link>
              .
            </p>
            <Link
              href="/budget"
              className="mt-7 inline-flex rounded-full bg-background px-6 py-3 font-semibold text-foreground transition-colors hover:bg-background/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-primary"
            >
              Plan your month
            </Link>
          </footer>
        </div>
      </article>
    </main>
  );
}
