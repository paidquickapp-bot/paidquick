// @polsia:user-owned — admin view of one-time Holiday annual purchases.

'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { apiFetch } from '@/lib/api-client';
import {
  type ProHolidayPurchase,
  proHolidayPurchaseReportSchema,
} from '@/lib/contracts/pro-holiday-purchases';

function dateLabel(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Date unavailable'
    : new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' }).format(date);
}

export function ProHolidayPurchasesReport() {
  const [items, setItems] = useState<ProHolidayPurchase[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    apiFetch('/api/admin/pro-holiday-purchases', { schema: proHolidayPurchaseReportSchema })
      .then((result) => setItems(result.items))
      .catch(() => setError(true));
  }, []);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Holiday annual purchases</CardTitle>
        <CardDescription>
          One-time $39 payments are recorded separately from recurring subscriptions.
        </CardDescription>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        {error ? (
          <p className="text-sm text-destructive" role="alert">
            Could not load Holiday annual purchases.
          </p>
        ) : items === null ? (
          <p className="text-sm text-muted-foreground" aria-live="polite">
            Loading purchases…
          </p>
        ) : items.length === 0 ? (
          <p className="text-sm text-muted-foreground">No Holiday annual purchases recorded.</p>
        ) : (
          <table className="w-full min-w-[52rem] text-left text-sm">
            <caption className="sr-only">Holiday annual one-time purchase records</caption>
            <thead>
              <tr className="border-b text-muted-foreground">
                <th scope="col" className="px-3 py-2 font-medium">
                  Account
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Offer
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Billing type
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Amount
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Purchased
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Pro access ends
                </th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id} className="border-b last:border-0">
                  <td className="break-all px-3 py-3">{item.email}</td>
                  <td className="px-3 py-3">{item.offerLabel}</td>
                  <td className="px-3 py-3">One-time payment</td>
                  <td className="whitespace-nowrap px-3 py-3">
                    {(item.amountCents / 100).toLocaleString('en-US', {
                      style: 'currency',
                      currency: 'USD',
                    })}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3">{dateLabel(item.paidAt)}</td>
                  <td className="whitespace-nowrap px-3 py-3">{dateLabel(item.accessEndsAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </CardContent>
    </Card>
  );
}
