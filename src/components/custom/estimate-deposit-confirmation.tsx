// @polsia:user-owned — freelancer confirmation island for estimate deposit reports.
'use client';

import { CheckCircle2, LoaderCircle, XCircle } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { apiFetch } from '@/lib/api-client';
import { estimateDepositReportResponseSchema } from '@/lib/contracts/estimate';

export function EstimateDepositConfirmation({
  estimateId,
  reportId,
  onConfirmed,
}: {
  estimateId: string;
  reportId: string;
  onConfirmed: () => void;
}) {
  const [busy, setBusy] = useState(false);

  async function review(action: 'confirm' | 'reject') {
    setBusy(true);
    try {
      await apiFetch(
        `/api/estimates/${encodeURIComponent(estimateId)}/deposit-reports/${encodeURIComponent(reportId)}/${action}`,
        { method: 'POST', schema: estimateDepositReportResponseSchema },
      );
      toast.success(
        action === 'confirm' ? 'Estimate deposit confirmed' : 'Deposit report rejected',
      );
      onConfirmed();
    } catch {
      toast.error(
        action === 'confirm'
          ? 'Could not confirm this estimate deposit'
          : 'Could not reject this deposit report',
      );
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
          {busy ? 'Saving…' : 'Confirm deposit'}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => void review('reject')}
          disabled={busy}
        >
          {busy ? (
            <LoaderCircle className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
          ) : (
            <XCircle aria-hidden="true" />
          )}
          {busy ? 'Saving…' : 'Reject report'}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        Recorded outside PaidQuick; it does not process, hold, or verify the funds.
      </p>
    </div>
  );
}
