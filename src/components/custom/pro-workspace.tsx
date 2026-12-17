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
import { UiLanguageSwitch, useDashboardCopy, useUiLanguage } from '@/components/custom/ui-language';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { apiFetch } from '@/lib/api-client';
import { trackMetaEvent } from '@/lib/business/meta-pixel';
import {
  canBuyAnotherProYear,
  PRO_MONTHLY_PRICE_USD,
  PRO_YEARLY_PRICE_USD,
} from '@/lib/business/pro';
import { readTikTokConsent } from '@/lib/business/tiktok-pixel';
import { type ProAccess, proStatusResponseSchema } from '@/lib/contracts/pro';
import { proSubscribeEventResponseSchema } from '@/lib/contracts/pro-subscribe-event';
import {
  type TrialDashboardResponse,
  trialDashboardResponseSchema,
} from '@/lib/contracts/pro-trial';
import { formatDashboardDate } from '@/lib/i18n/dashboard-copy';
import styles from './pro-workspace.module.css';

export function ProWorkspace() {
  const { language } = useUiLanguage();
  const copy = useDashboardCopy().home;
  const tryAgain = useDashboardCopy().common.tryAgain;
  const statusDisclosure = (status: string | undefined, periodEnd: string | null | undefined) =>
    copy.statusDisclosure(status ?? '', periodEnd ? formatDashboardDate(periodEnd, language) : '');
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
          {copy.checkingAccess}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <Card className="border-destructive/30 bg-card">
        <CardHeader>
          <CardTitle>{copy.loadErrorTitle}</CardTitle>
          <CardDescription>{copy.loadErrorBody}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button type="button" variant="outline" onClick={() => void loadAccess()}>
            <RefreshCw aria-hidden="true" />
            {tryAgain}
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (access?.active !== true) {
    const trialEnded = access?.trialEligible === false;
    return (
      <div className={styles.workspace}>
        <Card className="bg-card">
          <CardContent className="pt-6">
            <Button asChild size="default" className="h-auto min-h-9 whitespace-normal">
              <Link href="/dashboard/payments">
                <FileText aria-hidden="true" />
                {copy.freeInvoicesLink}
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          </CardContent>
        </Card>
        <InvoiceDefaultsSettings />
        <Card className="border-primary/20 bg-card shadow-lg shadow-primary/10">
          <CardHeader className="space-y-3">
            <Badge variant="outline" className="w-fit border-primary/30 text-primary">
              {copy.accessNeeded}
            </Badge>
            <CardTitle className="text-2xl">{copy.lockedTitle}</CardTitle>
            <CardDescription className="max-w-xl leading-6">
              {trialEnded ? copy.pausedBody : copy.lockedBody}
            </CardDescription>
            {access?.status === 'holiday_ended' ? (
              <p className="max-w-xl text-sm text-muted-foreground">
                {statusDisclosure(access.status, access.currentPeriodEnd)}
              </p>
            ) : null}
            <p className="max-w-xl text-sm text-muted-foreground">{copy.pricingLine}</p>
          </CardHeader>
          <CardContent className="flex flex-col items-start gap-3">
            {trialDashboard?.trialExists && !trialDashboard.active && !trialDashboard.paid ? (
              <p className="max-w-xl text-sm text-muted-foreground">
                {copy.remindersPaused(trialDashboard.pausedReminders)}
              </p>
            ) : null}
            <div className="flex flex-wrap gap-2">
              {trialEnded ? (
                <Button
                  asChild
                  size="default"
                  className="h-auto min-h-9 max-w-full whitespace-normal"
                >
                  <Link href="/upgrade">{copy.choosePlan}</Link>
                </Button>
              ) : (
                <ProTrialButton
                  plan="monthly"
                  size="default"
                  className="h-auto min-h-9 max-w-full whitespace-normal"
                >
                  {copy.startTrial}
                  <ArrowRight aria-hidden="true" />
                </ProTrialButton>
              )}
            </div>
            <Button asChild variant="link" className="h-auto px-0">
              <Link href="/pro">{copy.seePro}</Link>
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
            {isOwner ? copy.badgeOwner : isQaPro ? copy.badgeQa : copy.badgePro}
          </Badge>
          <div className="space-y-2">
            <h1 className="break-words text-2xl font-semibold tracking-tight text-foreground sm:text-4xl">
              {copy.heroTitle}
            </h1>
            <p className="max-w-2xl leading-7 text-muted-foreground">{copy.heroBody}</p>
          </div>
        </div>
        <div className="w-full max-w-full shrink-0 rounded-xl border border-primary/20 bg-card/80 px-4 py-3 text-sm sm:w-72">
          <p className="font-medium text-foreground">
            {isOwner
              ? copy.planOwner
              : isQaPro
                ? copy.planQa
                : access.status === 'trialing'
                  ? copy.planTrial
                  : access.status === 'one_time'
                    ? copy.planYear
                    : copy.planSubscription}
          </p>
          <p className="mt-1 text-muted-foreground">
            {isOwner
              ? copy.ownerBody
              : isQaPro
                ? copy.qaBody
                : statusDisclosure(access.status, access.currentPeriodEnd)}
          </p>
          {isLocalTrial && access.proAccessEndsAt ? (
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              {copy.prepaidRunsThrough(formatDashboardDate(access.proAccessEndsAt, language))}
            </p>
          ) : null}
          {access.status === 'one_time' ? (
            access.currentPeriodEnd &&
            !canBuyAnotherProYear(new Date(access.currentPeriodEnd)) ? null : (
              <Button asChild size="sm" variant="outline" className="mt-3 w-full">
                <Link href="/pro?plan=annual&continuation=renew">{copy.buyAnotherYear}</Link>
              </Button>
            )
          ) : isQaPro || isLocalTrial ? null : (
            <>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">{copy.renewsNote}</p>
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
              <p className="text-sm font-medium text-primary">{copy.trialKicker}</p>
              <h2 id="trial-progress" className="mt-1 text-xl font-semibold tracking-tight">
                {trialDashboard.active
                  ? copy.trialProgress(trialDashboard.sendsLeft, trialDashboard.daysLeft)
                  : copy.trialEnded}
              </h2>
              {trialDashboard.active && trialDashboard.sendsLeft === 0 ? (
                <p className="mt-2 text-sm text-destructive">{copy.sendCap}</p>
              ) : null}
              {!trialDashboard.active && trialDashboard.pausedReminders > 0 ? (
                <p className="mt-2 text-sm text-muted-foreground">
                  {copy.remindersPaused(trialDashboard.pausedReminders)}
                </p>
              ) : null}
            </div>
            <Button
              asChild
              variant="outline"
              className="h-auto max-w-full whitespace-normal text-left"
            >
              <Link href="/upgrade">{copy.choosePlan}</Link>
            </Button>
          </div>
          {isLocalTrial && !access.proAccessEndsAt ? (
            <div className="rounded-xl border border-primary/25 bg-primary/5 p-4">
              <p className="text-sm leading-6 text-foreground">{copy.pricingLine}</p>
              <p className="mt-2 text-sm text-muted-foreground">
                {copy.choosePlanAfterTrial}{' '}
                <Link
                  className="font-medium text-primary underline-offset-4 hover:underline"
                  href="/upgrade"
                >
                  {copy.seePlanChoices}
                </Link>
              </p>
            </div>
          ) : null}
          <div className="grid gap-3 border-t border-border/70 pt-4 sm:grid-cols-3">
            {(
              [
                ['paymentApp', copy.checklistPaymentApp],
                ['client', copy.checklistClient],
                ['estimate', copy.checklistEstimate],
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
          <p className="text-sm font-medium text-primary">{copy.startKicker}</p>
          <h2 id="workspace-start" className="mt-1 text-2xl font-semibold tracking-tight">
            {copy.startTitle}
          </h2>
        </div>
        <div className="grid min-w-0 gap-4 md:grid-cols-2">
          <DashboardCard
            title={copy.invoiceTitle}
            description={copy.invoiceDescription}
            action={<FileText className="size-5 text-primary" aria-hidden="true" />}
            className="border-primary/15"
          >
            <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-muted-foreground">{copy.invoiceNote}</p>
              <Button asChild size="sm">
                <Link href="/invoice">
                  {copy.invoiceCta}
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </DashboardCard>
          <DashboardCard
            title={copy.budgetTitle}
            description={copy.budgetDescription}
            action={<PiggyBank className="size-5 text-primary" aria-hidden="true" />}
            className="border-primary/15"
          >
            <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-muted-foreground">{copy.budgetNote}</p>
              <Button asChild size="sm">
                <Link href="/budget">
                  {copy.budgetCta}
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </DashboardCard>
          <DashboardCard
            title={copy.incomeTitle}
            description={copy.incomeDescription}
            action={<PiggyBank className="size-5 text-primary" aria-hidden="true" />}
            className="border-primary/15"
          >
            <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-muted-foreground">{copy.incomeNote}</p>
              <Button asChild size="sm">
                <Link href="/dashboard/income">
                  {copy.incomeCta}
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </DashboardCard>
          <DashboardCard
            title={copy.paymentsTitle}
            description={copy.paymentsDescription}
            action={<WalletCards className="size-5 text-primary" aria-hidden="true" />}
            className="border-primary/15"
          >
            <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-muted-foreground">{copy.paymentsNote}</p>
              <Button asChild size="sm">
                <Link href="/dashboard/payments">
                  {copy.paymentsCta}
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </DashboardCard>
          <DashboardCard
            title={copy.retainersTitle}
            description={copy.retainersDescription}
            action={<CalendarClock className="size-5 text-primary" aria-hidden="true" />}
            className="border-primary/15"
          >
            <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-muted-foreground">{copy.retainersNote}</p>
              <Button asChild size="sm">
                <Link href="/dashboard/retainers">
                  {copy.retainersCta}
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </DashboardCard>
          <DashboardCard
            title={copy.estimatesTitle}
            description={copy.estimatesDescription}
            action={<FileCheck2 className="size-5 text-primary" aria-hidden="true" />}
            className="border-primary/15"
          >
            <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-muted-foreground">{copy.estimatesNote}</p>
              <Button asChild size="sm">
                <Link href="/dashboard/estimates">
                  {copy.estimatesCta}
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
          <p className="text-sm font-semibold text-primary">{copy.settingsKicker}</p>
          <h2 id="workspace-settings" className="mt-1 text-2xl font-semibold tracking-tight">
            {copy.settingsTitle}
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
            {copy.settingsBody}
          </p>
        </div>
        <div className="grid gap-2 rounded-2xl border border-border/80 bg-card p-4 sm:p-5">
          <h3 className="text-base font-semibold">{copy.languageHeading}</h3>
          <p className="text-sm text-muted-foreground">{copy.languageBody}</p>
          <UiLanguageSwitch />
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
