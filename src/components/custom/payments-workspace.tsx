// @polsia:user-owned — Pro/trial/free payments workspace composition.
'use client';

import { LoaderCircle } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { DashboardHowToLink } from '@/components/custom/dashboard/dashboard-how-to-link';
import { InvoicePaymentSettings } from '@/components/custom/invoice-payment-settings';
import { InvoiceStatusDashboard } from '@/components/custom/invoice-status-dashboard';
import { PaymentsDashboard } from '@/components/custom/payments-dashboard';
import { useDashboardCopy } from '@/components/custom/ui-language';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { apiFetch } from '@/lib/api-client';
import { type ProAccess, proStatusResponseSchema } from '@/lib/contracts/pro';

/** "Money owed" page heading, in the dashboard UI language. */
export function PaymentsPageIntro() {
  const copy = useDashboardCopy().payments;
  return (
    <div>
      <p className="text-sm font-medium text-primary">{copy.kicker}</p>
      <h1 className="mt-1 text-3xl font-semibold tracking-tight">{copy.title}</h1>
      <p className="mt-2 max-w-2xl text-muted-foreground">{copy.intro}</p>
      <DashboardHowToLink className="mt-2" guide="invoices-reminders" />
    </div>
  );
}

export function PaymentsWorkspace() {
  const dashboardCopy = useDashboardCopy();
  const copy = dashboardCopy.payments;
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
        {copy.checkingAccess}
      </div>
    );
  if (error)
    return (
      <Card>
        <CardHeader>
          <CardTitle>{copy.unavailableTitle}</CardTitle>
          <CardDescription>{copy.unavailableBody}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button type="button" variant="outline" onClick={() => void load()}>
            {dashboardCopy.common.tryAgain}
          </Button>
        </CardContent>
      </Card>
    );
  // Free account (option 1, William Dec 16, 2026): saved invoices, who still owes you, Mark paid
  // and a plain share link. Pay buttons, reports, emails and reminders stay Pro.
  if (access?.active !== true)
    return (
      <div className="grid gap-6">
        <Card className="border-primary/20">
          <CardHeader>
            <CardTitle>{copy.free.title}</CardTitle>
            <CardDescription className="max-w-2xl leading-6">{copy.free.body}</CardDescription>
            <p className="max-w-2xl text-sm text-muted-foreground">{copy.free.linkNote}</p>
            <p className="max-w-2xl text-sm text-muted-foreground">{copy.free.proLine}</p>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Button asChild>
              <Link href="/invoice">{copy.free.newInvoice}</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/pro">{copy.free.seePro}</Link>
            </Button>
          </CardContent>
        </Card>
        <InvoiceStatusDashboard plan="free" />
      </div>
    );
  return (
    <div className="grid gap-6">
      <InvoiceStatusDashboard />
      <InvoicePaymentSettings />
      <PaymentsDashboard />
    </div>
  );
}
