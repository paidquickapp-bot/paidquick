// @polsia:user-owned — "Refer & Earn" dashboard: link, sharing, calculator, stats, payout settings.
'use client';

import {
  Check,
  Copy,
  ExternalLink,
  Gift,
  LoaderCircle,
  MessageCircle,
  MessageSquareText,
  Minus,
  Plus,
  Share2,
} from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { DashboardCard } from '@/components/custom/dashboard/dashboard-card';
import { ReferredPeopleCard } from '@/components/custom/referred-people-card';
import { SocialKitCard } from '@/components/custom/social-kit-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { apiFetch } from '@/lib/api-client';
import {
  buildFacebookShareUrl,
  clampReferralCount,
  formatReferralUsd,
  REFERRAL_CALCULATOR_MAX,
  REFERRAL_CALCULATOR_MIN,
  REFERRAL_CALCULATOR_PRESETS,
  REFERRAL_DISCLAIMER,
  REFERRAL_MIN_PAYOUT_CENTS,
  REFERRAL_SLIDER_STEPS,
  referralCalculator,
  referralCountFromSlider,
  sliderFromReferralCount,
} from '@/lib/business/referrals-rules';
import { buildSmsUrl, buildWhatsAppUrl } from '@/lib/business/share-links';
import {
  type ReferralDashboardResponse,
  referralConnectResponseSchema,
  referralDashboardResponseSchema,
} from '@/lib/contracts/referrals';
import { uiCopy } from '@/lib/i18n/ui-copy';

type ShareLanguage = 'en' | 'es';

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="min-w-0 rounded-xl border border-border/80 bg-card p-3">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 text-xl font-semibold tabular-nums text-foreground">{value}</p>
      {hint ? <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

function ReferralCalculator() {
  const [count, setCount] = useState(3);
  const result = referralCalculator(count);
  return (
    <DashboardCard
      title="Earnings calculator"
      description="Monthly Pro is $5. You earn $2 of it every month your friend stays."
    >
      <div className="grid gap-4">
        <div className="grid gap-2">
          <label htmlFor="referral-count" className="text-sm font-medium">
            Contractors you refer who stay on Pro
          </label>
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="size-9 p-0"
              aria-label="One fewer"
              onClick={() => setCount((value) => clampReferralCount(value - 1))}
              disabled={count <= REFERRAL_CALCULATOR_MIN}
            >
              <Minus aria-hidden="true" />
            </Button>
            <input
              type="range"
              min={0}
              max={REFERRAL_SLIDER_STEPS}
              step={1}
              value={sliderFromReferralCount(result.count)}
              onChange={(event) => setCount(referralCountFromSlider(Number(event.target.value)))}
              className="h-2 min-w-0 flex-1 cursor-pointer accent-primary"
              aria-label="Contractors you refer who stay on Pro"
              aria-valuetext={`${result.count.toLocaleString('en-US')} contractors`}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="size-9 p-0"
              aria-label="One more"
              onClick={() => setCount((value) => clampReferralCount(value + 1))}
              disabled={count >= REFERRAL_CALCULATOR_MAX}
            >
              <Plus aria-hidden="true" />
            </Button>
            <input
              id="referral-count"
              type="number"
              inputMode="numeric"
              min={REFERRAL_CALCULATOR_MIN}
              max={REFERRAL_CALCULATOR_MAX}
              value={result.count}
              onChange={(event) => setCount(clampReferralCount(Number(event.target.value)))}
              className="h-9 w-20 rounded-md border border-input bg-background px-2 text-right text-base font-semibold tabular-nums"
            />
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Quick picks">
            {REFERRAL_CALCULATOR_PRESETS.map((preset) => (
              <Button
                key={preset}
                type="button"
                size="sm"
                variant={result.count === preset ? 'default' : 'outline'}
                className="h-8 rounded-full px-3 text-xs"
                onClick={() => setCount(preset)}
              >
                {preset.toLocaleString('en-US')}
              </Button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Stat label="Per month" value={formatReferralUsd(result.monthlyCents)} />
          <Stat label="Per year" value={formatReferralUsd(result.yearlyCents)} />
        </div>
        <p className="rounded-xl border border-primary/25 bg-primary/5 p-3 text-sm font-medium text-foreground">
          3 referrals pays for your own Pro ($6 &gt; $5).
        </p>
        <p className="text-xs text-muted-foreground">{REFERRAL_DISCLAIMER}</p>
      </div>
    </DashboardCard>
  );
}

function ShareCard({
  data,
  onLanguageChange,
}: {
  data: ReferralDashboardResponse;
  onLanguageChange: (language: ShareLanguage) => void;
}) {
  const [copied, setCopied] = useState(false);
  const language: ShareLanguage = data.language;
  const copy = uiCopy(language);
  const message = copy.referral.shareMessage(data.link);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(data.link);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Could not copy the link. Select it and copy it manually.');
    }
  }

  return (
    <DashboardCard
      title="Your referral link"
      description="Anyone who signs up through it gets a 14-day free Pro trial."
    >
      <div className="grid gap-4">
        <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center">
          <code className="min-w-0 flex-1 truncate rounded-lg border border-border bg-muted px-3 py-2 text-sm">
            {data.link}
          </code>
          <Button type="button" onClick={() => void copyLink()}>
            {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
            {copied ? 'Copied' : 'Copy link'}
          </Button>
        </div>

        <fieldset className="flex flex-wrap items-center gap-2">
          <legend className="mb-2 text-sm font-medium">
            {uiCopy('en').referral.shareLanguage}
          </legend>
          {(['en', 'es'] as const).map((value) => (
            <Button
              key={value}
              type="button"
              size="sm"
              variant={language === value ? 'default' : 'outline'}
              aria-pressed={language === value}
              onClick={() => onLanguageChange(value)}
              lang={value}
            >
              {value === 'en' ? 'English' : 'Español'}
            </Button>
          ))}
        </fieldset>

        <p className="rounded-xl border border-border/80 bg-muted/60 p-3 text-sm" lang={language}>
          {message}
        </p>

        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            <a href={buildWhatsAppUrl(message)} target="_blank" rel="noopener noreferrer">
              <MessageCircle aria-hidden="true" />
              Send by WhatsApp
            </a>
          </Button>
          <Button asChild variant="outline" size="sm">
            <a href={buildSmsUrl(message)}>
              <MessageSquareText aria-hidden="true" />
              Send by text
            </a>
          </Button>
          <Button asChild variant="outline" size="sm">
            <a href={buildFacebookShareUrl(data.link)} target="_blank" rel="noopener noreferrer">
              <Share2 aria-hidden="true" />
              Share on Facebook
            </a>
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          Posting your link publicly? Say that you earn a reward, for example “#ad” or “I earn a
          referral reward”.
        </p>
      </div>
    </DashboardCard>
  );
}

function PayoutCard({
  data,
  onMethodChange,
  saving,
}: {
  data: ReferralDashboardResponse;
  onMethodChange: (method: 'cash' | 'credit') => void;
  saving: boolean;
}) {
  const [connecting, setConnecting] = useState(false);
  const [connectPending, setConnectPending] = useState(false);
  const payout = data.payout;
  const cashPending = payout.cashPayoutsPending || connectPending;

  async function setUpPayouts() {
    setConnecting(true);
    try {
      const result = await apiFetch('/api/referrals/connect', {
        method: 'POST',
        schema: referralConnectResponseSchema,
      });
      window.location.assign(result.url);
    } catch (error) {
      const cause = (error as { cause?: { code?: string } }).cause;
      if (cause?.code === 'connect_not_enabled') {
        setConnectPending(true);
      } else {
        toast.error('Could not start payout setup. Please try again.');
      }
      setConnecting(false);
    }
  }

  const cashStatus = payout.payoutsEnabled
    ? { label: 'Ready for payouts', tone: 'default' as const }
    : payout.hasStripeAccount && payout.detailsSubmitted
      ? { label: 'Stripe is reviewing your details', tone: 'secondary' as const }
      : payout.hasStripeAccount
        ? { label: 'Setup not finished', tone: 'secondary' as const }
        : { label: 'Not set up', tone: 'outline' as const };

  return (
    <DashboardCard
      title="How you get paid"
      description={`Paid on the 1st of each month once your available balance reaches ${formatReferralUsd(REFERRAL_MIN_PAYOUT_CENTS)}.`}
    >
      <div className="grid gap-3">
        <fieldset className="grid gap-3 sm:grid-cols-2" disabled={saving}>
          <legend className="sr-only">Payout method</legend>
          <label
            className={`grid cursor-pointer gap-1 rounded-xl border p-3 ${
              payout.preferredMethod === 'cash' ? 'border-primary bg-primary/5' : 'border-border'
            }`}
          >
            <span className="flex items-center gap-2 text-sm font-semibold">
              <input
                type="radio"
                name="referral-payout-method"
                value="cash"
                checked={payout.preferredMethod === 'cash'}
                onChange={() => onMethodChange('cash')}
                className="accent-primary"
              />
              Cash to your bank
            </span>
            <span className="text-xs text-muted-foreground">
              Sent through Stripe to the bank account you add.
            </span>
          </label>
          <label
            className={`grid cursor-pointer gap-1 rounded-xl border p-3 ${
              payout.preferredMethod === 'credit' ? 'border-primary bg-primary/5' : 'border-border'
            }`}
          >
            <span className="flex items-center gap-2 text-sm font-semibold">
              <input
                type="radio"
                name="referral-payout-method"
                value="credit"
                checked={payout.preferredMethod === 'credit'}
                onChange={() => onMethodChange('credit')}
                className="accent-primary"
              />
              Pro credit
            </span>
            <span className="text-xs text-muted-foreground">
              Get $2.50 of credit for every $2 earned. Credit applies to your monthly Pro plan’s
              invoices.
            </span>
          </label>
        </fieldset>

        {payout.preferredMethod === 'cash' ? (
          cashPending ? (
            <p className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 text-sm font-medium">
              Cash payouts are being set up — your balance is safe.
            </p>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <Badge variant={cashStatus.tone}>{cashStatus.label}</Badge>
              {!payout.payoutsEnabled ? (
                <Button type="button" onClick={() => void setUpPayouts()} disabled={connecting}>
                  {connecting ? (
                    <LoaderCircle aria-hidden="true" className="animate-spin" />
                  ) : (
                    <ExternalLink aria-hidden="true" />
                  )}
                  {payout.hasStripeAccount ? 'Finish payout setup' : 'Set up payouts with Stripe'}
                </Button>
              ) : null}
            </div>
          )
        ) : null}

        {payout.lastPayout ? (
          <p className="text-xs text-muted-foreground">
            Last payout ({payout.lastPayout.periodKey}):{' '}
            {payout.lastPayout.method === 'credit' && payout.lastPayout.creditCents !== null
              ? `${formatReferralUsd(payout.lastPayout.creditCents)} Pro credit`
              : formatReferralUsd(payout.lastPayout.amountCents)}{' '}
            — {payout.lastPayout.status === 'paid' ? 'paid' : 'not completed yet'}
          </p>
        ) : null}
        <p className="text-xs text-muted-foreground">
          Stripe collects the tax details it needs. If you receive $600 or more in a year, Stripe
          may send you a 1099 tax form.
        </p>
      </div>
    </DashboardCard>
  );
}

export function ReferEarnDashboard() {
  const [data, setData] = useState<ReferralDashboardResponse | null>(null);
  const [error, setError] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async (refresh = false) => {
    try {
      const result = await apiFetch(`/api/referrals${refresh ? '?refresh=1' : ''}`, {
        schema: referralDashboardResponseSchema,
      });
      setData(result);
      setError(false);
    } catch {
      setError(true);
    }
  }, []);

  useEffect(() => {
    const returning = new URLSearchParams(window.location.search).has('payouts');
    void load(returning);
  }, [load]);

  async function saveSettings(update: {
    preferredMethod?: 'cash' | 'credit';
    language?: ShareLanguage;
  }) {
    if (!data) return;
    const previous = data;
    setData({
      ...data,
      ...(update.language ? { language: update.language } : {}),
      payout: update.preferredMethod
        ? { ...data.payout, preferredMethod: update.preferredMethod }
        : data.payout,
    });
    setSaving(true);
    try {
      await apiFetch('/api/referrals/settings', {
        method: 'POST',
        body: JSON.stringify(update),
      });
    } catch {
      setData(previous);
      toast.error('Could not save that change. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  const stats = data?.stats;

  return (
    <div className="grid gap-6">
      <header className="grid gap-2">
        <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.12em] text-primary">
          <Gift aria-hidden="true" className="size-4" />
          Refer &amp; Earn
        </p>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Earn $2 every month for every contractor you bring to PaidQuick
        </h1>
        <p className="text-sm text-muted-foreground sm:text-base">
          Plus $10 for every yearly plan. Your friend gets a 14-day free trial.
        </p>
      </header>

      {error && !data ? (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-destructive/30 p-4">
          <p className="text-sm text-destructive" role="alert">
            We couldn’t load your referral link.
          </p>
          <Button type="button" variant="outline" size="sm" onClick={() => void load()}>
            Try again
          </Button>
        </div>
      ) : !data || !stats ? (
        <p className="text-sm text-muted-foreground" aria-live="polite">
          Loading your referral link…
        </p>
      ) : (
        <>
          <ShareCard data={data} onLanguageChange={(language) => void saveSettings({ language })} />

          <SocialKitCard link={data.link} initialLanguage={data.language} />

          <DashboardCard title="Your results" description="Updated every 15 minutes.">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <Stat label="Link clicks" value={String(stats.clicks)} />
              <Stat label="Signups" value={String(stats.signups)} />
              <Stat label="On trial" value={String(stats.onTrial)} />
              <Stat label="Paying customers" value={String(stats.paying)} />
              <Stat
                label="Earned this month"
                value={formatReferralUsd(stats.earnedThisMonthCents)}
              />
              <Stat
                label="Pending (on hold)"
                value={formatReferralUsd(stats.pendingCents)}
                hint="Held 30 days after each payment"
              />
              <Stat
                label="Available"
                value={formatReferralUsd(Math.max(0, stats.availableCents))}
              />
              <Stat label="Paid out to date" value={formatReferralUsd(stats.paidOutCents)} />
            </div>
          </DashboardCard>

          <ReferredPeopleCard people={data.people} />

          <PayoutCard
            data={data}
            saving={saving}
            onMethodChange={(preferredMethod) => void saveSettings({ preferredMethod })}
          />
        </>
      )}

      <ReferralCalculator />

      <DashboardCard title="The rules, in short">
        <ul className="grid list-disc gap-1.5 pl-5 text-sm text-muted-foreground">
          <li>You earn only on people you refer directly — one level, never their referrals.</li>
          <li>$2 for each paid month of monthly Pro, $10 for each $39 yearly plan.</li>
          <li>Earnings are held 30 days and canceled if the payment is refunded or disputed.</li>
          <li>No self-referrals or fake accounts. Trials and $0 invoices don’t earn.</li>
          <li>
            {formatReferralUsd(REFERRAL_MIN_PAYOUT_CENTS)} minimum, paid on the 1st of each month.
          </li>
        </ul>
        <p className="mt-3 text-sm">
          <Link
            href="/referral-terms"
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            Read the full program terms
          </Link>
        </p>
      </DashboardCard>
    </div>
  );
}
