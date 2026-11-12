// @polsia:user-owned — Pro payment settings and activity page.
import type { Metadata } from 'next';
import { PaymentsPageIntro, PaymentsWorkspace } from '@/components/custom/payments-workspace';

export const metadata: Metadata = {
  title: 'Money owed',
  description: 'See what is outstanding, what is overdue, and what has been paid this month.',
  alternates: { canonical: '/dashboard/payments' },
};

export default function PaymentsPage() {
  return (
    <div className="grid gap-6">
      <PaymentsPageIntro />
      <PaymentsWorkspace />
    </div>
  );
}
