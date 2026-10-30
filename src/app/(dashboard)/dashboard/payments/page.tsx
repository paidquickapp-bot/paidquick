// @polsia:user-owned — Pro payment settings and activity page.
import type { Metadata } from 'next';
import { HowToLink } from '@/components/custom/how-to-link';
import { PaymentsWorkspace } from '@/components/custom/payments-workspace';

export const metadata: Metadata = {
  title: 'Money owed',
  description: 'See what is outstanding, what is overdue, and what has been paid this month.',
  alternates: { canonical: '/dashboard/payments' },
};

export default function PaymentsPage() {
  return (
    <div className="grid gap-6">
      <div>
        <p className="text-sm font-medium text-primary">PaidQuick Pro</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">Money owed</h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          Keep an eye on outstanding invoices, follow up on overdue balances, and confirm client
          payment reports from one place.
        </p>
        <HowToLink className="mt-2" guide="invoices-reminders" />
      </div>
      <PaymentsWorkspace />
    </div>
  );
}
