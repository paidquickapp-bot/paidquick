// @polsia:user-owned — Pro/trial/free payments workspace composition.
'use client';

import { LoaderCircle } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { InvoicePaymentSettings } from '@/components/custom/invoice-payment-settings';
import { InvoiceStatusDashboard } from '@/components/custom/invoice-status-dashboard';
import { PaymentsDashboard } from '@/components/custom/payments-dashboard';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { apiFetch } from '@/lib/api-client';
import { type ProAccess, proStatusResponseSchema } from '@/lib/contracts/pro';

export function PaymentsWorkspace() {
  const [access, setAccess] = useState<ProAccess | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      setAccess(await apiFetch('/api/pro/status', { schema: proStatusResponseSchema }));
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  if (loading)
    return (
      <div
        className="flex min-h-64 items-center justify-center text-sm text-muted-foreground"
        aria-busy="true"
      >
        <LoaderCircle
          className="mr-2 size-4 animate-spin motion-reduce:animate-none"
          aria-hidden="true"
        />
        Checking Pro access…
      </div>
    );
  if (error)
    return (
      <Card>
        <CardHeader>
          <CardTitle>Payments workspace unavailable</CardTitle>
          <CardDescription>We could not check Pro access right now.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button type="button" variant="outline" onClick={() => void load()}>
            Try again
          </Button>
        </CardContent>
      </Card>
    );
  if (access?.active !== true)
    return (
      <Card className="border-primary/20 shadow-lg shadow-primary/10">
        <CardHeader>
          <CardTitle>Pay Now is a Pro feature</CardTitle>
          <CardDescription>
            Save your own provider links or instructions, add them to new hosted invoices and
            emails, and let clients report payments for your confirmation.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild>
            <Link href="/pro">Start My 7-Day Free Trial</Link>
          </Button>
        </CardContent>
      </Card>
    );
  return (
    <div className="grid gap-6">
      <InvoiceStatusDashboard />
      <InvoicePaymentSettings />
      <PaymentsDashboard />
    </div>
  );
}
