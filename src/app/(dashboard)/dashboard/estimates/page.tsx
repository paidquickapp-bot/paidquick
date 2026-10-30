// @polsia:user-owned — Pro estimates page shell.
import type { Metadata } from 'next';
import { EstimatesWorkspace } from '@/components/custom/estimates-workspace';
import { HowToLink } from '@/components/custom/how-to-link';

export const metadata: Metadata = {
  title: 'Estimates',
  description: 'Create, send, and convert PaidQuick Pro estimates into invoices.',
  alternates: { canonical: '/dashboard/estimates' },
};

export default function EstimatesPage() {
  return (
    <div className="grid gap-3">
      <HowToLink className="justify-self-start" guide="estimates-deposits" />
      <EstimatesWorkspace />
    </div>
  );
}
