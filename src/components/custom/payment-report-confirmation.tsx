// @polsia:user-owned — freelancer confirmation island for client payment reports.
'use client';

import { CheckCircle2, LoaderCircle, XCircle } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { apiFetch } from '@/lib/api-client';
import { paymentReportConfirmResponseSchema } from '@/lib/contracts/invoice-payments';

export function PaymentReportConfirmation({
  invoiceId,
  reportId,
  onReviewed,
}: {
  invoiceId: string;
  reportId: string;
  onReviewed: () => void;
}) {
  const [busy, setBusy] = useState(false);
  async function review(decision: 'confirm' | 'reject') {
    setBusy(true);
    try {
      const result = await apiFetch(
        `/api/invoices/${encodeURIComponent(invoiceId)}/payments/reports/${encodeURIComponent(reportId)}/${decision}`,
        {
          method: 'POST',
          schema: paymentReportConfirmResponseSchema,
        },
      );
      toast.success(
        decision === 'confirm'
          ? result.status === 'paid'
            ? 'Invoice marked paid'
            : 'Payment report confirmed'
          : 'Payment report rejected',
      );
      onReviewed();
    } catch {
      toast.error(`Could not ${decision} this payment report`);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="flex min-w-48 flex-col items-start gap-1">
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" onClick={() => void review('confirm')} disabled={busy}>
          {busy ? (
            <LoaderCircle className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
          ) : (
            <CheckCircle2 aria-hidden="true" />
          )}
          {busy ? 'Saving…' : 'Confirm payment'}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => void review('reject')}
          disabled={busy}
        >
          <XCircle aria-hidden="true" /> Reject
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        Confirm only after checking the payment outside PaidQuick. Reports do not verify or hold
        funds.
      </p>
    </div>
  );
}
