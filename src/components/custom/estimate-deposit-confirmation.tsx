// @polsia:user-owned — freelancer confirmation island for estimate deposit reports.
'use client';

import { CheckCircle2, LoaderCircle, XCircle } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { useDashboardCopy } from '@/components/custom/ui-language';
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
  const dashboardCopy = useDashboardCopy();
  const copy = dashboardCopy.deposit;
  const [busy, setBusy] = useState(false);

  async function review(action: 'confirm' | 'reject') {
    setBusy(true);
    try {
      await apiFetch(
        `/api/estimates/${encodeURIComponent(estimateId)}/deposit-reports/${encodeURIComponent(reportId)}/${action}`,
        { method: 'POST', schema: estimateDepositReportResponseSchema },
      );
      toast.success(action === 'confirm' ? copy.confirmedToast : copy.rejectedToast);
      onConfirmed();
    } catch {
      toast.error(action === 'confirm' ? copy.confirmFailed : copy.rejectFailed);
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
          {busy ? dashboardCopy.common.saving : copy.confirm}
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
          {busy ? dashboardCopy.common.saving : copy.rejectReport}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">{copy.note}</p>
    </div>
  );
}
