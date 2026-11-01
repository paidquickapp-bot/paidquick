// @polsia:user-owned — member-only PaidQuick Pro workspace island.

'use client';

import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Circle,
  FileCheck2,
  FileText,
  LoaderCircle,
  PiggyBank,
  RefreshCw,
  Sparkles,
  WalletCards,
} from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { DashboardCard } from '@/components/custom/dashboard/dashboard-card';
import { InvoiceBrandingSettings } from '@/components/custom/invoice-branding-settings';
import { InvoiceDefaultsSettings } from '@/components/custom/invoice-defaults-settings';
import { InvoicePaymentSettings } from '@/components/custom/invoice-payment-settings';
import { InvoiceServices } from '@/components/custom/invoice-services';
import { ProBillingButton } from '@/components/custom/pro-billing-button';
import { ProTrialButton } from '@/components/custom/pro-trial-button';
import { SavedClients } from '@/components/custom/saved-clients';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { apiFetch } from '@/lib/api-client';
import { trackMetaEvent } from '@/lib/business/meta-pixel';
import {
  canBuyAnotherProYear,
  formatProDate,
  getProStatusDisclosure,
  PRO_MONTHLY_PRICE_USD,
  PRO_PRICING_LINE,
  PRO_YEARLY_PRICE_USD,
} from '@/lib/business/pro';
import { readTikTokConsent } from '@/lib/business/tiktok-pixel';
import { type ProAccess, proStatusResponseSchema } from '@/lib/contracts/pro';
import { proSubscribeEventResponseSchema } from '@/lib/contracts/pro-subscribe-event';
import {
  TRIAL_SEND_CAP_MESSAGE,
  type TrialDashboardResponse,
  trialDashboardResponseSchema,
} from '@/lib/contracts/pro-trial';
import styles from './pro-workspace.module.css';

export function ProWorkspace() {
  const [access, setAccess] = useState<ProAccess | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [trialDashboard, setTrialDashboard] = useState<TrialDashboardResponse | null>(null);
  const subscribeEventChecked = useRef(false);
  const loadAccess = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const result = await apiFetch('/api/pro/status', { schema: proStatusResponseSchema });
      setAccess(result);
      const trial = await apiFetch('/api/pro/trial/dashboard', {
        schema: trialDashboardResponseSchema,
      });
      setTrialDashboard(trial);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAccess();
  }, [loadAccess]);

  useEffect(() => {
    if (
      loading ||
      access?.status !== 'active' ||
      readTikTokConsent() !== 'accepted' ||
      subscribeEventChecked.current
    ) {
      return;
    }
    subscribeEventChecked.current = true;
    void apiFetch('/api/pro/subscribe-event', {
      method: 'POST',
      schema: proSubscribeEventResponseSchema,
    })
      .then(({ eventId }) => {
        if (eventId !== null) {
          trackMetaEvent(
            'Subscribe',
            {
              // Current pricing: the prepaid year is $39, monthly is $5.
              value:
                access?.plan === 'holiday_annual' ? PRO_YEARLY_PRICE_USD : PRO_MONTHLY_PRICE_USD,
              currency: 'USD',
            },
            `pro-first-payment:${eventId}`,
          );
        }
      })
      .catch(() => {
        subscribeEventChecked.current = false;
      });
  }, [access?.plan, access?.status, loading]);

  if (loading) {
    return (
      <div className="flex min-h-80 items-center justify-center rounded-2xl border border-border/70 bg-card/60">
        <div className="flex items-center gap-3 text-sm text-muted-foreground" aria-live="polite">
          <LoaderCircle
            className="size-4 animate-spin motion-reduce:animate-none"
            aria-hidden="true"
          />
          Checking your Pro access…
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <Card className="border-destructive/30 bg-card">
        <CardHeader>
          <CardTitle>We could not load your workspace</CardTitle>
          <CardDescription>
            Your account is still protected. Try the access check again in a moment.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button type="button" variant="outline" onClick={() => void loadAccess()}>
            <RefreshCw aria-hidden="true" />
            Try again
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (access?.active !== true) {
    const trialEnded = access?.trialEligible === false;
    return (
      <div className={styles.workspace}>
        <InvoiceDefaultsSettings />
        <Card className="border-primary/20 bg-card shadow-lg shadow-primary/10">
          <CardHeader className="space-y-3">
            <Badge variant="outline" className="w-fit border-primary/30 text-primary">
              Pro access needed
            </Badge>
            <CardTitle className="text-2xl">
              Your private workspace is ready when you are.
            </CardTitle>
            <CardDescription className="max-w-xl leading-6">
              {trialEnded
                ? 'Pro access is paused. Your account data is saved, and Free features keep working.'
                : 'Set your invoice defaults now for future PaidQuick Pro invoices. The rest of this workspace is reserved for active Pro members.'}
            </CardDescription>
            {access?.status === 'holiday_ended' ? (
              <p className="max-w-xl text-sm text-muted-foreground">
                {getProStatusDisclosure(access.status, access.currentPeriodEnd)}
              </p>
            ) : null}
            <p className="max-w-xl text-sm text-muted-foreground">Pro: {PRO_PRICING_LINE}</p>
          </CardHeader>
          <CardContent className="flex flex-col items-start gap-3">
            {trialDashboard?.trialExists && !trialDashboard.active && !trialDashboard.paid ? (
              <p className="max-w-xl text-sm text-muted-foreground">
                {trialDashboard.pausedReminders} reminders paused, pick a plan to keep them going.
              </p>
            ) : null}
            <div className="flex flex-wrap gap-2">
              {trialEnded ? (
                <Button
                  asChild
                  size="default"
                  className="h-auto min-h-9 max-w-full whitespace-normal"
                >
                  <Link href="/upgrade">Choose your plan · from $5/month</Link>
                </Button>
              ) : (
                <ProTrialButton
                  plan="monthly"
                  size="default"
                  className="h-auto min-h-9 max-w-full whitespace-normal"
                >
                  Start 7-day free trial · no card needed
                  <ArrowRight aria-hidden="true" />
                </ProTrialButton>
              )}
            </div>
            <Button asChild variant="link" className="h-auto px-0">
              <Link href="/pro">See PaidQuick Pro</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const isQaPro = access.status === 'qa_pro';
  const isOwner = access.plan === 'owner';
  const isLocalTrial = access.plan === 'trial' && access.status === 'trialing';

  return (
    <div className={styles.workspace}>
      <section className={styles.hero}>
        <div className="min-w-0 space-y-3">
          <Badge className="gap-1.5">
            <Sparkles aria-hidden="true" />
            {isOwner
              ? 'Owner access is active'
              : isQaPro
                ? 'QA Pro access is active'
                : 'Pro access is active'}
          </Badge>
          <div className="space-y-2">
            <h1 className="break-words text-2xl font-semibold tracking-tight text-foreground sm:text-4xl">
              Your PaidQuick Pro workspace
            </h1>
            <p className="max-w-2xl leading-7 text-muted-foreground">
              Save the payment destinations you own, place them on new hosted invoices and emails,
              and confirm client reports after checking your provider.
            </p>
          </div>
        </div>
        <div className="w-full max-w-full shrink-0 rounded-xl border border-primary/20 bg-card/80 px-4 py-3 text-sm sm:w-72">
          <p className="font-medium text-foreground">
            {isOwner
              ? 'Owner access'
              : isQaPro
                ? 'QA Pro access'
                : access.status === 'trialing'
                  ? 'Free trial'
                  : access.status === 'one_time'
                    ? 'Pro year (prepaid)'
                    : 'Pro subscription'}
          </p>
          <p className="mt-1 text-muted-foreground">
            {isOwner
              ? 'You own this PaidQuick site, so every Pro feature is on. No Stripe purchase is attached.'
              : isQaPro
                ? 'Test access is active for this QA business. No Stripe purchase is attached.'
                : getProStatusDisclosure(access.status, access.currentPeriodEnd)}
          </p>
          {isLocalTrial && access.proAccessEndsAt ? (
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              Your prepaid Pro year runs through {formatProDate(access.proAccessEndsAt)} after your
              trial ends.
            </p>
          ) : null}
          {access.status === 'one_time' ? (
            access.currentPeriodEnd &&
            !canBuyAnotherProYear(new Date(access.currentPeriodEnd)) ? null : (
              <Button asChild size="sm" variant="outline" className="mt-3 w-full">
                <Link href="/pro?plan=annual&continuation=renew">
                  Buy another year — ${PRO_YEARLY_PRICE_USD}
                </Link>
              </Button>
            )
          ) : isQaPro || isLocalTrial ? null : (
            <>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                Renews automatically unless you cancel. Manage billing or cancel in the hosted
                portal.
              </p>
              <ProBillingButton className="mt-3 w-full" />
            </>
          )}
        </div>
      </section>

      {trialDashboard?.trialExists && !trialDashboard.paid ? (
        <section
          aria-labelledby="trial-progress"
          className="grid gap-4 rounded-2xl border border-primary/20 bg-card p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-primary">
                Your 7-day free trial · no card needed
              </p>
              <h2 id="trial-progress" className="mt-1 text-xl font-semibold tracking-tight">
                {trialDashboard.active
                  ? `${trialDashboard.sendsLeft} of 10 sends left · ${trialDashboard.daysLeft} days left`
                  : 'Your trial has ended'}
              </h2>
              {trialDashboard.active && trialDashboard.sendsLeft === 0 ? (
                <p className="mt-2 text-sm text-destructive">{TRIAL_SEND_CAP_MESSAGE}</p>
              ) : null}
              {!trialDashboard.active && trialDashboard.pausedReminders > 0 ? (
                <p className="mt-2 text-sm text-muted-foreground">
                  {trialDashboard.pausedReminders} reminders paused, pick a plan to keep them going.
                </p>
              ) : null}
            </div>
            <Button
              asChild
              variant="outline"
              className="h-auto max-w-full whitespace-normal text-left"
            >
              <Link href="/upgrade">Choose your plan · from $5/month</Link>
            </Button>
          </div>
          {isLocalTrial && !access.proAccessEndsAt ? (
            <div className="rounded-xl border border-primary/25 bg-primary/5 p-4">
              <p className="text-sm leading-6 text-foreground">Pro: {PRO_PRICING_LINE}</p>
              <p className="mt-2 text-sm text-muted-foreground">
                Choose a plan after your trial ends.{' '}
                <Link
                  className="font-medium text-primary underline-offset-4 hover:underline"
                  href="/upgrade"
                >
                  See plan choices
                </Link>
              </p>
            </div>
          ) : null}
          <div className="grid gap-3 border-t border-border/70 pt-4 sm:grid-cols-3">
            {(
              [
                ['paymentApp', 'Add payment app'],
                ['client', 'Add client'],
                ['estimate', 'Send first estimate'],
              ] as const
            ).map(([key, label]) => {
              const complete = trialDashboard.checklist[key];
              return (
                <div key={key} className="flex items-center gap-2 text-sm">
                  {complete ? (
                    <CheckCircle2 className="size-4 text-primary" aria-hidden="true" />
                  ) : (
                    <Circle className="size-4 text-muted-foreground" aria-hidden="true" />
                  )}
                  <span className={complete ? 'text-foreground' : 'text-muted-foreground'}>
                    {label}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      <section aria-labelledby="workspace-start" className={styles.startSection}>
        <div>
          <p className="text-sm font-medium text-primary">A clear first step</p>
          <h2 id="workspace-start" className="mt-1 text-2xl font-semibold tracking-tight">
            Pick up where your work begins
          </h2>
        </div>
        <div className="grid min-w-0 gap-4 md:grid-cols-2">
          <DashboardCard
            title="Start with an invoice"
            description="Create, download, or email a polished invoice to your next client."
            action={<FileText className="size-5 text-primary" aria-hidden="true" />}
            className="border-primary/15"
          >
            <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-muted-foreground">
                Pro members can send the finished invoice by email from the editor.
              </p>
              <Button asChild size="sm">
                <Link href="/invoice">
                  Open invoice
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </DashboardCard>
          <DashboardCard
            title="Plan your month"
            description="See what is coming in, going out, and what is left."
            action={<PiggyBank className="size-5 text-primary" aria-hidden="true" />}
            className="border-primary/15"
          >
            <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-muted-foreground">Your plan stays in this browser.</p>
              <Button asChild size="sm">
                <Link href="/budget">
                  Open budget
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </DashboardCard>
          <DashboardCard
            title="Income and tax"
            description="See paid cash, outstanding invoices, and a personal tax set-aside estimate."
            action={<PiggyBank className="size-5 text-primary" aria-hidden="true" />}
            className="border-primary/15"
          >
            <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-muted-foreground">
                Set the percentage you want to reserve from paid income.
              </p>
              <Button asChild size="sm">
                <Link href="/dashboard/income">
                  Open income
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </DashboardCard>
          <DashboardCard
            title="Get paid online"
            description="Send a hosted invoice with your own provider links or instructions, then confirm client payment reports."
            action={<WalletCards className="size-5 text-primary" aria-hidden="true" />}
            className="border-primary/15"
          >
            <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-muted-foreground">
                Track pending, partial, and paid invoice activity.
              </p>
              <Button asChild size="sm">
                <Link href="/dashboard/payments">
                  Open payments
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </DashboardCard>
          <DashboardCard
            title="Schedule repeat work"
            description="Send recurring retainer invoices on your weekly, monthly, or custom cadence."
            action={<CalendarClock className="size-5 text-primary" aria-hidden="true" />}
            className="border-primary/15"
          >
            <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-muted-foreground">
                Clients pay manually through your saved Pay Now choices.
              </p>
              <Button asChild size="sm">
                <Link href="/dashboard/retainers">
                  Open retainers
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </DashboardCard>
          <DashboardCard
            title="Send estimates"
            description="Get client approval online, collect an optional deposit, then turn the accepted estimate into an invoice."
            action={<FileCheck2 className="size-5 text-primary" aria-hidden="true" />}
            className="border-primary/15"
          >
            <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-muted-foreground">
                Keep the next step clear for you and your client.
              </p>
              <Button asChild size="sm">
                <Link href="/dashboard/estimates">
                  Open estimates
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </DashboardCard>
        </div>
      </section>

      <section
        id="settings"
        aria-labelledby="workspace-settings"
        className={styles.settingsSection}
      >
        <div className={styles.settingsHeading}>
          <p className="text-sm font-semibold text-primary">Business details</p>
          <h2 id="workspace-settings" className="mt-1 text-2xl font-semibold tracking-tight">
            Workspace settings
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
            Keep your invoice identity, payment choices, defaults, services, and saved clients ready
            for the next job.
          </p>
        </div>
        <InvoiceBrandingSettings />
        <InvoicePaymentSettings />
        <InvoiceDefaultsSettings />
        <InvoiceServices />
        <SavedClients />
      </section>
    </div>
  );
}
