// @polsia:user-owned — Pro payment activity dashboard island.
'use client';

import { LoaderCircle, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { AccountantExportActions } from '@/components/custom/accountant-export-actions';
import { useDashboardCopy, useUiLanguage } from '@/components/custom/ui-language';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { apiFetch } from '@/lib/api-client';
import {
  type DashboardPaymentRow,
  dashboardPaymentsResponseSchema,
} from '@/lib/contracts/invoice-payments';
import { type DashboardCopy, formatDashboardMoney } from '@/lib/i18n/dashboard-copy';
import type { UiLanguage } from '@/lib/i18n/ui-language';

function money(cents: number, currency: DashboardPaymentRow['currency'], language: UiLanguage) {
  return formatDashboardMoney(cents, currency, language);
}

function statusLabel(status: DashboardPaymentRow['status'], copy: DashboardCopy['payments']) {
  if (status === 'succeeded' || status === 'confirmed') return copy.statusConfirmed;
  if (status === 'reported') return copy.statusReported;
  if (status === 'rejected') return copy.statusRejected;
  if (status === 'pending') return copy.statusProcessing;
  return copy.statusFailed;
}

export function PaymentsDashboard() {
  const { language } = useUiLanguage();
  const dashboardCopy = useDashboardCopy();
  const copy = dashboardCopy.payments;
  const [items, setItems] = useState<DashboardPaymentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      setItems(
        (await apiFetch('/api/dashboard/payments', { schema: dashboardPaymentsResponseSchema }))
          .items,
      );
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <Card>
      <CardHeader className="gap-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <CardTitle>{copy.activityTitle}</CardTitle>
            <CardDescription>{copy.activityDescription}</CardDescription>
          </div>
          <AccountantExportActions />
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground" aria-live="polite">
            <LoaderCircle
              className="size-4 animate-spin motion-reduce:animate-none"
              aria-hidden="true"
            />{' '}
            {copy.loading}
          </p>
        ) : error ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-destructive" role="alert">
              {copy.loadError}
            </p>
            <Button type="button" variant="outline" size="sm" onClick={() => void load()}>
              <RefreshCw aria-hidden="true" /> {dashboardCopy.common.tryAgain}
            </Button>
          </div>
        ) : items.length === 0 ? (
          <p className="text-sm text-muted-foreground">{copy.empty}</p>
        ) : (
          <>
            <div className="grid gap-3 sm:hidden">
              {items.map((item) => (
                <PaymentCard key={item.id} item={item} copy={copy} language={language} />
              ))}
            </div>
            <div className="hidden overflow-x-auto sm:block">
              <table className="w-full min-w-[34rem] text-left text-sm">
                <thead className="border-b text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="px-2 py-3 font-medium">{copy.columnInvoice}</th>
                    <th className="px-2 py-3 font-medium">{copy.columnClient}</th>
                    <th className="px-2 py-3 font-medium">{copy.columnAmount}</th>
                    <th className="px-2 py-3 font-medium">{copy.columnStatus}</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr className="border-b last:border-0" key={item.id}>
                      <td className="px-2 py-3 font-medium">{item.invoiceNumber}</td>
                      <td className="px-2 py-3">{item.clientName}</td>
                      <td className="px-2 py-3">
                        {money(item.amountCents, item.currency, language)}
                      </td>
                      <td className="px-2 py-3">{statusLabel(item.status, copy)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function PaymentCard({
  item,
  copy,
  language,
}: {
  item: DashboardPaymentRow;
  copy: DashboardCopy['payments'];
  language: UiLanguage;
}) {
  return (
    <article className="grid min-w-0 gap-3 rounded-xl border border-border/70 p-4">
      <div className="flex min-w-0 items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="break-words font-medium">{item.invoiceNumber}</h3>
          <p className="mt-1 break-words text-sm text-muted-foreground">{item.clientName}</p>
        </div>
        <span className="max-w-[12rem] shrink-0 whitespace-normal rounded-full border border-border px-2.5 py-1 text-right text-xs font-semibold">
          {statusLabel(item.status, copy)}
        </span>
      </div>
      <dl className="grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-muted-foreground">{copy.columnAmount}</dt>
          <dd className="mt-1 font-medium tabular-nums">
            {money(item.amountCents, item.currency, language)}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">{copy.columnStatus}</dt>
          <dd className="mt-1 font-medium">{statusLabel(item.status, copy)}</dd>
        </div>
      </dl>
    </article>
  );
}
