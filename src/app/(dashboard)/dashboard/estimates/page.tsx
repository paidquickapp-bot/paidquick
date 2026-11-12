// @polsia:user-owned — Pro estimates page shell.
import type { Metadata } from 'next';
import { DashboardHowToLink } from '@/components/custom/dashboard/dashboard-how-to-link';
import { EstimatesWorkspace } from '@/components/custom/estimates-workspace';

export const metadata: Metadata = {
  title: 'Estimates',
  description: 'Create, send, and convert PaidQuick Pro estimates into invoices.',
  alternates: { canonical: '/dashboard/estimates' },
};

export default function EstimatesPage() {
  return (
    <div className="grid gap-3">
      <DashboardHowToLink className="justify-self-start" guide="estimates-deposits" />
      <EstimatesWorkspace />
    </div>
  );
}
