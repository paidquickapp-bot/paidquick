// @polsia:user-owned — Pro payment activity dashboard island.
'use client';

import { LoaderCircle, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { AccountantExportActions } from '@/components/custom/accountant-export-actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { apiFetch } from '@/lib/api-client';
import {
  type DashboardPaymentRow,
  dashboardPaymentsResponseSchema,
} from '@/lib/contracts/invoice-payments';

function money(cents: number, currency: DashboardPaymentRow['currency']) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(cents / 100);
}

function statusLabel(status: DashboardPaymentRow['status']) {
  if (status === 'succeeded' || status === 'confirmed') return 'Payment Confirmed';
  if (status === 'reported') return 'Payment Reported · Awaiting Verification';
  if (status === 'rejected') return 'Payment Rejected';
  if (status === 'pending') return 'Processing';
  return 'Failed';
}

export function PaymentsDashboard() {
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
            <CardTitle>Invoice payment activity</CardTitle>
            <CardDescription>
              Legacy payment activity plus client-reported provider payments. Reported payments
              remain pending until you confirm them.
            </CardDescription>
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
            Loading payments…
          </p>
        ) : error ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-destructive" role="alert">
              We could not load payment activity.
            </p>
            <Button type="button" variant="outline" size="sm" onClick={() => void load()}>
              <RefreshCw aria-hidden="true" /> Try again
            </Button>
          </div>
        ) : items.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No hosted invoice payments yet. Payments will appear here after a client starts
            checkout.
          </p>
        ) : (
          <>
            <div className="grid gap-3 sm:hidden">
              {items.map((item) => (
                <PaymentCard key={item.id} item={item} />
              ))}
            </div>
            <div className="hidden overflow-x-auto sm:block">
              <table className="w-full min-w-[34rem] text-left text-sm">
                <thead className="border-b text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="px-2 py-3 font-medium">Invoice</th>
                    <th className="px-2 py-3 font-medium">Client</th>
                    <th className="px-2 py-3 font-medium">Amount</th>
                    <th className="px-2 py-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr className="border-b last:border-0" key={item.id}>
                      <td className="px-2 py-3 font-medium">{item.invoiceNumber}</td>
                      <td className="px-2 py-3">{item.clientName}</td>
                      <td className="px-2 py-3">{money(item.amountCents, item.currency)}</td>
                      <td className="px-2 py-3">{statusLabel(item.status)}</td>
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

function PaymentCard({ item }: { item: DashboardPaymentRow }) {
  return (
    <article className="grid min-w-0 gap-3 rounded-xl border border-border/70 p-4">
      <div className="flex min-w-0 items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="break-words font-medium">{item.invoiceNumber}</h3>
          <p className="mt-1 break-words text-sm text-muted-foreground">{item.clientName}</p>
        </div>
        <span className="max-w-[12rem] shrink-0 whitespace-normal rounded-full border border-border px-2.5 py-1 text-right text-xs font-semibold">
          {statusLabel(item.status)}
        </span>
      </div>
      <dl className="grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-muted-foreground">Amount</dt>
          <dd className="mt-1 font-medium tabular-nums">
            {money(item.amountCents, item.currency)}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Status</dt>
          <dd className="mt-1 font-medium">{statusLabel(item.status)}</dd>
        </div>
      </dl>
    </article>
  );
}
