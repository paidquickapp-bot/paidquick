// @polsia:user-owned — recurring retainer dashboard shell.
import type { Metadata } from 'next';
import { RecurringInvoiceWorkspace } from '@/components/custom/recurring-invoice-workspace';

export const metadata: Metadata = {
  title: 'Retainers',
  description: 'Schedule recurring hosted retainer invoices with your saved Pay Now options.',
  alternates: { canonical: '/dashboard/retainers' },
};

export default function RetainersPage() {
  return (
    <div className="grid gap-6">
      <div>
        <p className="text-sm font-medium text-primary">PaidQuick Pro</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">Recurring retainers</h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          Schedule hosted invoices for repeat work. Your client pays manually through the saved Pay
          Now destination or instructions you control.
        </p>
      </div>
      <RecurringInvoiceWorkspace />
    </div>
  );
}
