// @polsia:user-owned — public monthly budget planner shell.
import type { Metadata } from 'next';
import { BudgetPlanner } from '@/components/custom/budget-planner';
import { seoMetadata } from '@/lib/seo';

export const metadata: Metadata = seoMetadata({
  title: 'Monthly Budget Planner | PaidQuick',
  description: 'Plan your monthly income and bills with a simple, no-signup budget planner.',
  path: '/budget',
});

export default function BudgetPage() {
  return (
    <main className="budget-page">
      <section className="budget-intro" aria-labelledby="budget-title">
        <p className="budget-kicker">PaidQuick / free tool</p>
        <h1 id="budget-title">Plan your month.</h1>
        <p>See your income, expenses, and what’s left—all in one place.</p>
      </section>
      <BudgetPlanner />
    </main>
  );
}
