// @polsia:user-owned — client island for PaidQuick Pro access and checkout.

'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useRetryableSession } from '@/components/custom/dashboard/use-retryable-session';
import { HowToLink } from '@/components/custom/how-to-link';
import { ProBillingButton } from '@/components/custom/pro-billing-button';
import { ProHostedInvoiceMockup } from '@/components/custom/pro-hosted-invoice-mockup';
import { Button } from '@/components/ui/button';
import { apiFetch } from '@/lib/api-client';
import {
  formatProDate,
  getProStatusDisclosure,
  HOLIDAY_ANNUAL_BUTTON_LABEL,
  HOLIDAY_ANNUAL_COPY,
  HOLIDAY_DEAL_COPY,
  PRO_PLANS,
  PRO_TRIAL_LIMITS_DISCLOSURE,
  PRO_TRIAL_TERMS,
  type ProPlanKey,
} from '@/lib/business/pro';
import { startProTrialOrCheckout } from '@/lib/business/pro-checkout';
import { type ProAccess, proStatusResponseSchema } from '@/lib/contracts/pro';
import styles from './pro-page.module.css';

const howItWorks = [
  'Add your Venmo, Cash App, PayPal, or Zelle details once.',
  'Send your invoice link with clear payment options connected to your own accounts.',
  'Your client pays you directly, then can report that they have paid.',
  'Check your own account, confirm the payment, and mark the invoice paid.',
] as const;

const suppliedFeatures = [
  'One-tap Pay Now buttons for Venmo, Cash App, PayPal, and Zelle',
  'Clear payment instructions for Venmo, Cash App, PayPal, and Zelle',
  'Hosted invoice links and emails you can send from PaidQuick',
  'A QR code that opens each hosted invoice',
  'Saved clients, so you never retype a name or address',
  'Recurring invoices for retainers, sent weekly, monthly, or on your own schedule',
  '"I\'ve paid" reports, so you know when a client says they\'ve paid',
  'You stay in control. Nothing is marked paid until you confirm it.',
] as const;

const verifiedFeatures = [
  'Automated invoice reminders',
  'Money Owed dashboard',
  'Estimates with client approval and optional deposits',
  'Invoice deposits and partial payment requests with installment tracking',
  'Income and tax dashboard with expense tracking and receipt photos',
  'Invoice preview accent color',
  'Invoice logo controls',
  'Invoice defaults for numbering, payment terms, notes, and automatic late fees',
  'Saved invoice services',
  'Duplicate hosted invoices',
  'Record offline payment amounts and installment history',
  'Accountant CSV exports for invoices, payments, and expenses',
] as const;

const comparisonRows = [
  ['Free invoice PDFs', '3 per month', 'Unlimited'],
  ['Invoice generator and PDF delivery', 'Emailed after email verification', 'yes'],
  ['3 invoice templates', 'yes', 'yes'],
  ['Budget planner', 'yes', 'yes'],
  ['Pay Now buttons (Venmo, Cash App, PayPal, and Zelle)', 'Pro only', 'Pro only'],
  ['Hosted invoice links and emails', 'Pro only', 'Pro only'],
  ['Saved clients', 'Pro only', 'Pro only'],
  ['Recurring retainer invoices', 'Pro only', 'Pro only'],
  ['"I\'ve paid" reports and confirmation', 'Pro only', 'Pro only'],
  ['Invoice reminders', 'Pro only', 'Pro only'],
  ['Money Owed dashboard', 'Pro only', 'Pro only'],
  ['Estimates', 'Pro only', 'Pro only'],
  ['Invoice deposits, partial payment requests, and installment tracking', 'Pro only', 'Pro only'],
  ['QR code for hosted invoices', 'Pro only', 'Pro only'],
  ['Income and tax dashboard with expenses and receipt photos', 'Pro only', 'Pro only'],
  ['Invoice preview accent color', 'Pro only', 'Pro only'],
  ['Invoice logo controls', 'Pro only', 'Pro only'],
  ['Invoice defaults, payment terms, notes, and automatic late fees', 'Pro only', 'Pro only'],
  ['Saved invoice services', 'Pro only', 'Pro only'],
  ['Duplicate hosted invoices', 'Pro only', 'Pro only'],
  ['Offline payment recording for installments', 'Pro only', 'Pro only'],
  ['Accountant CSV exports for invoices, payments, and expenses', 'Pro only', 'Pro only'],
] as const;

const safetyCopy =
  'PaidQuick never processes or holds payments. Clients pay through your own Venmo, Cash App, PayPal, or Zelle account, and each provider handles its own fees and terms.';

interface ProCheckoutProps {
  initialPlan: ProPlanKey;
  cancelled?: boolean;
  holidayDealAvailable?: boolean;
  planChoiceOnly?: boolean;
  continueHolidayAnnual?: boolean;
}

export function ProCheckout({
  initialPlan,
  cancelled = false,
  holidayDealAvailable = false,
  planChoiceOnly = false,
  continueHolidayAnnual = false,
}: ProCheckoutProps) {
  const { data: session, isRetryableError, retrySession } = useRetryableSession();
  const [access, setAccess] = useState<ProAccess | null>(null);
  const [checkoutPending, setCheckoutPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadStatus = useCallback(async () => {
    setError(null);
    try {
      const result = await apiFetch('/api/pro/status', { schema: proStatusResponseSchema });
      setAccess(result);
    } catch {
      setError('We could not check Pro access right now. Please try again.');
    }
  }, []);

  useEffect(() => {
    if (session?.user) void loadStatus();
  }, [loadStatus, session?.user]);

  async function startTrialOrChoosePlan(
    plan: ProPlanKey,
    holidayDeal = false,
    continueOneTimeAnnual = false,
  ) {
    setCheckoutPending(true);
    setError(null);
    try {
      const result = await startProTrialOrCheckout(plan, holidayDeal, continueOneTimeAnnual);
      if (result.kind === 'flagged') {
        setError(
          access?.trialMessage ??
            "Looks like you've already had a PaidQuick trial. Pick a plan, or contact us if this is a mistake.",
        );
        setCheckoutPending(false);
        return;
      }
      window.location.assign(result.kind === 'active' ? '/dashboard' : result.url);
    } catch {
      setError('Pro access is not available right now. Please try again shortly.');
      setCheckoutPending(false);
    }
  }

  const active = access?.active === true;
  const activeTrial = active && access?.plan === 'trial';
  const hasHolidayAnnualPurchase =
    access?.plan === 'holiday_annual' || access?.proAccessEndsAt !== undefined;
  const activeHolidayAnnual = active && hasHolidayAnnualPurchase;
  const holidayAnnualOfferAvailable = holidayDealAvailable && !hasHolidayAnnualPurchase;
  const paying = active && !activeTrial && !activeHolidayAnnual;
  const trialEnded = access?.trialEligible === false && !active;
  function trialAction(plan: ProPlanKey, className?: string, holidayDeal = false) {
    if (paying) {
      return (
        <Button asChild size="lg" className={className}>
          <Link href="/dashboard">Open Pro workspace</Link>
        </Button>
      );
    }

    if (isRetryableError && !session?.user) {
      return (
        <Button
          type="button"
          size="lg"
          variant="outline"
          className={className}
          onClick={retrySession}
        >
          Retry account check
        </Button>
      );
    }

    if (!session?.user) {
      if (continueHolidayAnnual) {
        return (
          <Button asChild size="lg" className={className}>
            <Link href="/login?callbackURL=%2Fpro%3Fplan%3Dannual%26continuation%3Dholiday">
              Continue with $90/year
            </Link>
          </Button>
        );
      }
      return (
        <Button asChild size="lg" className={className}>
          <Link
            data-paidquick-funnel="free-trial-cta"
            href={`/signup?plan=${plan}${holidayDeal ? '&offer=holiday-2026' : ''}`}
          >
            {holidayDeal && plan === 'annual'
              ? HOLIDAY_ANNUAL_BUTTON_LABEL
              : 'Start my 7-day free trial, no card needed'}
          </Link>
        </Button>
      );
    }

    if (activeHolidayAnnual && plan !== 'annual') {
      return (
        <Button asChild size="lg" variant="outline" className={className}>
          <Link href="/dashboard">Open Pro workspace</Link>
        </Button>
      );
    }

    const continueOneTimeAnnual =
      plan === 'annual' && !holidayDeal && (hasHolidayAnnualPurchase || continueHolidayAnnual);

    return (
      <Button
        type="button"
        size="lg"
        className={className}
        data-paidquick-funnel={activeTrial || trialEnded ? 'pro-plan-checkout' : 'free-trial-cta'}
        onClick={() => void startTrialOrChoosePlan(plan, holidayDeal, continueOneTimeAnnual)}
        disabled={checkoutPending}
      >
        {checkoutPending
          ? 'Opening secure checkout…'
          : holidayDeal
            ? plan === 'annual'
              ? HOLIDAY_ANNUAL_BUTTON_LABEL
              : 'Choose Holiday Deal · $5/month'
            : continueOneTimeAnnual
              ? 'Continue with $90/year'
              : `Choose ${PRO_PLANS[plan].priceLabel}`}
      </Button>
    );
  }

  function planChoices() {
    return (
      <div className={styles.planGrid}>
        {holidayDealAvailable && !activeHolidayAnnual ? (
          <>
            <article className={`${styles.choiceCard} ${styles.holidayChoice}`}>
              <p className={styles.choiceEyebrow}>Holiday Deal · monthly</p>
              <h3>$5/month</h3>
              <p>Locked for life while your subscription remains active.</p>
              {trialAction('monthly', styles.choiceCta, true)}
            </article>
          </>
        ) : null}
        {holidayAnnualOfferAvailable ? (
          <>
            <article className={`${styles.choiceCard} ${styles.holidayChoice}`}>
              <p className={styles.choiceEyebrow}>Holiday Deal · annual</p>
              <h3>$39 one-time</h3>
              <p>{HOLIDAY_ANNUAL_COPY}</p>
              {trialAction('annual', styles.choiceCta, true)}
            </article>
          </>
        ) : null}
        <article className={styles.choiceCard}>
          <p className={styles.choiceEyebrow}>Regular · monthly</p>
          <h3>$9/month</h3>
          <p>Paid monthly. Cancel any time through the billing portal.</p>
          {trialAction('monthly', styles.choiceCta)}
        </article>
        <article className={styles.choiceCard}>
          <p className={styles.choiceEyebrow}>Regular · annual</p>
          <h3>$90/year</h3>
          <p>Two months free compared with regular monthly billing.</p>
          {trialAction('annual', styles.choiceCta)}
        </article>
      </div>
    );
  }

  const trialBillingCopy = activeTrial
    ? `Your original 7-day trial remains active through ${formatProDate(access?.trialEndsAt ?? access?.currentPeriodEnd) ?? 'its scheduled end date'}. Billing starts when that trial ends.`
    : trialEnded
      ? 'Your 7-day trial has ended, so billing starts when checkout completes.'
      : 'If you are eligible for the 7-day trial, choosing a plan starts it now and billing begins after those original seven days. An active trial keeps its original end date.';

  if (planChoiceOnly) {
    return (
      <div className={`${styles.page} ${styles.upgradePage}`}>
        <header className={styles.upgradeIntro}>
          <p className={styles.eyebrow}>PaidQuick Pro</p>
          <h1>Choose your plan</h1>
          <p>{trialBillingCopy}</p>
          {holidayDealAvailable && !activeHolidayAnnual ? (
            <p className={styles.offerDeadline}>
              Holiday Deal choices are available through Dec 31, 2026 at 11:59 PM ET.
            </p>
          ) : null}
        </header>
        {cancelled ? (
          <output className={styles.notice}>
            Checkout was cancelled. No Pro access was changed.
          </output>
        ) : null}
        {error ? (
          <p className={styles.error} role="alert">
            {error}
          </p>
        ) : null}
        {access?.trialFlagged && access.trialMessage ? (
          <p className={styles.error} role="alert">
            {access.trialMessage}
          </p>
        ) : null}
        {paying ? (
          <section className={styles.payingState}>
            <strong>Your Pro subscription is active.</strong>
            <p>{getProStatusDisclosure(access?.status, access?.currentPeriodEnd)}</p>
            <Button asChild size="lg">
              <Link href="/dashboard">Open Pro workspace</Link>
            </Button>
          </section>
        ) : (
          <>
            {planChoices()}
            <p className={styles.choiceFootnote}>{trialBillingCopy}</p>
            {!session?.user ? (
              <p className={styles.signInPrompt}>
                Already have an account? <Link href="/login?callbackURL=%2Fupgrade">Sign in</Link>
              </p>
            ) : null}
          </>
        )}
        <p className={styles.safetyNote}>{safetyCopy}</p>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <section className={styles.hero} aria-labelledby="pro-page-title">
        <div className={styles.heroCopy}>
          <p className={styles.eyebrow}>PaidQuick PRO</p>
          <h1 id="pro-page-title" className={styles.heroTitle}>
            Get paid through Venmo, Cash App, PayPal, or Zelle, without the back-and-forth.
          </h1>
          <p className={styles.heroLead}>
            Add your payment accounts once. Every invoice you send gets a Pay Now button that goes
            straight to you. {PRO_TRIAL_LIMITS_DISCLOSURE}
          </p>
          <div className={styles.heroCta}>
            {trialAction(initialPlan, styles.primaryCta)}
            <p>
              Pro features pause after 7 days unless you choose a plan. PaidQuick never processes or
              holds payments, and your Free features and account data remain available.
            </p>
          </div>
          <p className={styles.trialNote}>
            {paying
              ? getProStatusDisclosure(access?.status, access?.currentPeriodEnd)
              : activeTrial
                ? trialBillingCopy
                : trialEnded
                  ? 'Your 7-day free trial has ended. No card was needed to start. Pro features are paused; your account data is retained and Free features continue. Choose a plan below to resume Pro.'
                  : holidayDealAvailable && !activeHolidayAnnual
                    ? 'Start with a 7-day free trial, no card needed. After the trial, choose the available Holiday Deal or regular Pro pricing.'
                    : PRO_TRIAL_TERMS}
          </p>
          <p className={styles.trialNote}>{safetyCopy}</p>
          {holidayAnnualOfferAvailable ? (
            <p className="rounded-xl border border-primary/25 bg-primary/5 p-4 text-sm leading-6 text-foreground">
              {HOLIDAY_DEAL_COPY}
            </p>
          ) : null}
          <HowToLink guide="trial-setup" />
        </div>

        <ProHostedInvoiceMockup />
      </section>

      <section className={styles.contentSection} aria-labelledby="how-it-works-heading">
        <div className={styles.sectionIntro}>
          <p className={styles.sectionKicker}>A simpler way to get paid</p>
          <h2 id="how-it-works-heading">How it works</h2>
        </div>
        <ol className={styles.steps}>
          {howItWorks.map((step, index) => (
            <li className={styles.step} key={step}>
              <span className={styles.stepNumber} aria-hidden="true">
                {String(index + 1).padStart(2, '0')}
              </span>
              <p>{step}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className={styles.contentSection} aria-labelledby="everything-heading">
        <div className={styles.sectionIntro}>
          <p className={styles.sectionKicker}>Built for the way you work</p>
          <h2 id="everything-heading">Everything in Pro</h2>
        </div>
        <ul className={styles.featureGrid}>
          {suppliedFeatures.map((feature) => (
            <li key={feature}>
              <span className={styles.checkmark} aria-hidden="true">
                ✓
              </span>
              <span>{feature}</span>
            </li>
          ))}
          {verifiedFeatures.map((feature) => (
            <li key={feature}>
              <span className={styles.checkmark} aria-hidden="true">
                ✓
              </span>
              <span>{feature}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.comparisonSection} aria-labelledby="comparison-heading">
        <div className={styles.sectionIntro}>
          <p className={styles.sectionKicker}>Choose the plan that fits</p>
          <h2 id="comparison-heading">Free vs. Pro</h2>
        </div>
        <div className={styles.tableWrap}>
          <table className={styles.comparisonTable}>
            <caption className="sr-only">Free vs. Pro feature comparison</caption>
            <thead>
              <tr>
                <th scope="col">Feature</th>
                <th scope="col">Free</th>
                <th scope="col">Pro</th>
              </tr>
            </thead>
            <tbody>
              {comparisonRows.map(([feature, free, pro]) => (
                <tr key={feature}>
                  <th scope="row">{feature}</th>
                  <td>{free}</td>
                  <td>{pro}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className={styles.purchaseSection} aria-labelledby="safety-heading">
        <div className={styles.purchaseCopy}>
          <p className={styles.sectionKicker}>Start with confidence</p>
          <h2 id="safety-heading">Is my money safe?</h2>
          <p>{safetyCopy}</p>
        </div>
        <aside className={styles.purchaseCard} aria-label="PaidQuick Pro trial">
          {cancelled && (
            <output className={styles.notice}>
              Checkout was cancelled. No Pro access was changed.
            </output>
          )}
          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}
          {access?.trialFlagged && access.trialMessage ? (
            <p className={styles.error} role="alert">
              {access.trialMessage}
            </p>
          ) : null}
          <p className={styles.cardKicker}>PaidQuick PRO</p>
          {paying ? (
            <div className={styles.activeState}>
              <strong>Your Pro subscription is active.</strong>
              <p>{getProStatusDisclosure(access?.status, access?.currentPeriodEnd)}</p>
              <div className={styles.actionRow}>
                <Button asChild size="lg">
                  <Link href="/dashboard">Open Pro workspace</Link>
                </Button>
                <ProBillingButton />
              </div>
            </div>
          ) : (
            <>
              {activeTrial ? (
                <output className={styles.trialNote}>{trialBillingCopy}</output>
              ) : null}
              {holidayAnnualOfferAvailable ? (
                <section
                  id="holiday-deal"
                  className={styles.holidayDealPanel}
                  aria-labelledby="holiday-deal-heading"
                >
                  <div>
                    <p className={styles.cardKicker}>Available through Dec 31, 2026</p>
                    <h3 id="holiday-deal-heading" className={styles.holidayDealTitle}>
                      Holiday Deal
                    </h3>
                    <p className={styles.holidayDealCopy}>{HOLIDAY_DEAL_COPY}</p>
                  </div>
                </section>
              ) : null}
              {planChoices()}
              <p className={styles.cardFinePrint}>{trialBillingCopy}</p>
              <p className="text-sm">
                <Link
                  className="font-medium text-primary underline-offset-4 hover:underline"
                  href="/compare/invoice-fly"
                >
                  Compare
                </Link>
              </p>
              {!session?.user && (
                <p className={styles.signInPrompt}>
                  Already have an account? <Link href="/login?callbackURL=%2Fupgrade">Sign in</Link>
                </p>
              )}
            </>
          )}
        </aside>
      </section>

      <section className={styles.finalCta} aria-labelledby="final-cta-heading">
        <p className={styles.sectionKicker}>PaidQuick PRO</p>
        <h2 id="final-cta-heading">
          Stop chasing payments. Start the 7-day free trial, no card needed.
        </h2>
        {trialAction(initialPlan, styles.primaryCta)}
      </section>
    </div>
  );
}
