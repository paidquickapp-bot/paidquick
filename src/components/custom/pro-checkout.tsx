// @polsia:user-owned — client island for PaidQuick Pro access and checkout.

'use client';

import Link from 'next/link';
import { type ReactNode, useCallback, useEffect, useState } from 'react';
import { useRetryableSession } from '@/components/custom/dashboard/use-retryable-session';
import { HowToLink } from '@/components/custom/how-to-link';
import { ProBillingButton } from '@/components/custom/pro-billing-button';
import { TapToPayDemo } from '@/components/custom/tap-to-pay-demo';
import { Button } from '@/components/ui/button';
import { apiFetch } from '@/lib/api-client';
import {
  canBuyAnotherProYear,
  formatProDate,
  getProStatusDisclosure,
  PRO_DAY_MS,
  PRO_MONTHLY_PRICE_USD,
  PRO_PLANS,
  PRO_TRIAL_CTA_LABEL,
  PRO_TRIAL_LIMITS_DISCLOSURE,
  PRO_TRIAL_TERMS,
  PRO_YEARLY_PRICE_USD,
  PRO_YEARLY_RENEWAL_WINDOW_DAYS,
  PRO_YEARLY_SAVINGS_PERCENT,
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
  'Card payments through your own Stripe account (Stripe processes the card; PaidQuick never holds your money)',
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
  'Job photos from your phone camera, plus permits and receipts attached to invoices and estimates',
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
  ['Free invoice PDFs', 'Unlimited, instant download', 'Unlimited'],
  ['Invoice templates', 'Classic only', 'All 5'],
  ['Your logo, no PaidQuick footer', 'Pro only', 'Pro only'],
  ['Budget planner', 'yes', 'yes'],
  ['Pay Now buttons (Venmo, Cash App, PayPal, and Zelle)', 'Pro only', 'Pro only'],
  ['Saved invoice list with running invoice numbers', 'Free account', 'yes'],
  ['Plain invoice link you share yourself (no Pay buttons)', 'Free account', 'yes'],
  ['Hosted invoice links with Pay buttons, and emails from PaidQuick', 'Pro only', 'Pro only'],
  ['Saved clients', 'Pro only', 'Pro only'],
  ['Recurring retainer invoices', 'Pro only', 'Pro only'],
  ['"I\'ve paid" reports and confirmation', 'Pro only', 'Pro only'],
  ['Invoice reminders', 'Pro only', 'Pro only'],
  ['Who still owes you, with Mark paid', 'Free account', 'yes'],
  ['Estimates', 'Pro only', 'Pro only'],
  ['Job photos and attachments (permits, receipts)', 'Pro only', 'Pro only'],
  ['Invoice deposits, partial payment requests, and installment tracking', 'Pro only', 'Pro only'],
  ['QR code for hosted invoices', 'Pro only', 'Pro only'],
  ['Income and tax dashboard with expenses and receipt photos', 'Pro only', 'Pro only'],
  ['Invoice preview accent color', 'Pro only', 'Pro only'],
  ['Invoice logo controls', 'Pro only', 'Pro only'],
  ['Invoice defaults, payment terms, notes, and automatic late fees', 'Pro only', 'Pro only'],
  ['Saved invoice services', 'Pro only', 'Pro only'],
  ['Repeat a saved invoice', 'Free account', 'yes'],
  ['Offline payment recording for installments', 'Pro only', 'Pro only'],
  ['Accountant CSV exports for invoices, payments, and expenses', 'Pro only', 'Pro only'],
] as const;

const safetyCopy =
  'PaidQuick never processes or holds payments. Clients pay through your own Venmo, Cash App, PayPal, or Zelle account, and each provider handles its own fees and terms.';

const renewYearLabel = `Buy another year — $${PRO_YEARLY_PRICE_USD}`;
const switchMonthlyLabel = `Switch to $${PRO_MONTHLY_PRICE_USD}/month`;

interface ProCheckoutProps {
  initialPlan: ProPlanKey;
  cancelled?: boolean;
  planChoiceOnly?: boolean;
  /** Set from `?continuation=renew` links (prepaid-year reminder emails and the dashboard). */
  continueHolidayAnnual?: boolean;
  /** Server-rendered social proof (testimonials + live count) shown under the hero. */
  proof?: ReactNode;
}

export function ProCheckout({
  initialPlan,
  cancelled = false,
  planChoiceOnly = false,
  continueHolidayAnnual = false,
  proof,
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

  async function startTrialOrChoosePlan(plan: ProPlanKey, continuePrepaidYear = false) {
    setCheckoutPending(true);
    setError(null);
    try {
      const result = await startProTrialOrCheckout(plan, continuePrepaidYear);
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
  const hasPrepaidYear =
    access?.plan === 'holiday_annual' ||
    (access?.proAccessEndsAt !== undefined && access?.proAccessEndsAt !== null);
  // A subscriber who once bought a year still gets proAccessEndsAt, so status decides here.
  const activePrepaidYear =
    active && (access?.status === 'one_time' || (activeTrial && hasPrepaidYear));
  const prepaidYearEndsAt = access?.proAccessEndsAt ? new Date(access.proAccessEndsAt) : null;
  const canRenewYear =
    !prepaidYearEndsAt ||
    Number.isNaN(prepaidYearEndsAt.getTime()) ||
    canBuyAnotherProYear(prepaidYearEndsAt);
  const renewalOpensOn = prepaidYearEndsAt
    ? formatProDate(
        new Date(prepaidYearEndsAt.getTime() - PRO_YEARLY_RENEWAL_WINDOW_DAYS * PRO_DAY_MS),
      )
    : null;
  const paying = active && !activeTrial && !activePrepaidYear;
  const trialEnded = access?.trialEligible === false && !active;
  function trialAction(plan: ProPlanKey, className?: string) {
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
        const callbackURL = encodeURIComponent(`/pro?plan=${plan}&continuation=renew`);
        return (
          <Button asChild size="lg" className={className}>
            <Link href={`/login?callbackURL=${callbackURL}`}>
              {plan === 'annual' ? renewYearLabel : switchMonthlyLabel}
            </Link>
          </Button>
        );
      }
      return (
        <Button asChild size="lg" className={className}>
          <Link data-paidquick-funnel="free-trial-cta" href={`/signup?plan=${plan}`}>
            {PRO_TRIAL_CTA_LABEL}
          </Link>
        </Button>
      );
    }

    if (hasPrepaidYear && plan === 'annual' && !canRenewYear) {
      return (
        <Button type="button" size="lg" variant="outline" className={className} disabled>
          {renewalOpensOn ? `Next year available from ${renewalOpensOn}` : 'Your year is active'}
        </Button>
      );
    }

    const continuePrepaidYear = hasPrepaidYear || continueHolidayAnnual;

    return (
      <Button
        type="button"
        size="lg"
        className={className}
        data-paidquick-funnel={activeTrial || trialEnded ? 'pro-plan-checkout' : 'free-trial-cta'}
        onClick={() => void startTrialOrChoosePlan(plan, continuePrepaidYear)}
        disabled={checkoutPending}
      >
        {checkoutPending
          ? 'Opening secure checkout…'
          : continuePrepaidYear
            ? plan === 'annual'
              ? renewYearLabel
              : switchMonthlyLabel
            : `Choose ${PRO_PLANS[plan].priceLabel}`}
      </Button>
    );
  }

  function planChoices() {
    return (
      <div className={styles.planGrid}>
        <article className={styles.choiceCard}>
          <p className={styles.choiceEyebrow}>Monthly</p>
          <h3>{PRO_PLANS.monthly.priceLabel}</h3>
          <p>{PRO_PLANS.monthly.description}</p>
          {trialAction('monthly', styles.choiceCta)}
        </article>
        <article className={styles.choiceCard}>
          <p className={styles.choiceEyebrow}>Yearly · save {PRO_YEARLY_SAVINGS_PERCENT}%</p>
          <h3>{PRO_PLANS.annual.priceLabel}</h3>
          <p>{`Paid once, no auto-renew. Save ${PRO_YEARLY_SAVINGS_PERCENT}% vs monthly ($${PRO_MONTHLY_PRICE_USD * 12} vs $${PRO_YEARLY_PRICE_USD}).`}</p>
          {trialAction('annual', styles.choiceCta)}
        </article>
      </div>
    );
  }

  const trialBillingCopy = activeTrial
    ? `Your 7-day trial runs through ${formatProDate(access?.trialEndsAt ?? access?.currentPeriodEnd) ?? 'its scheduled end date'}. Monthly billing, or your prepaid year, starts when the trial ends.`
    : activePrepaidYear
      ? canRenewYear
        ? 'Your year is ending soon. Buy another year and it starts when this one ends, so you lose no days. Or switch to monthly, billed from that date.'
        : `You can buy your next year from ${renewalOpensOn ?? '30 days before your year ends'}. Switching to monthly starts billing when your year ends.`
      : trialEnded
        ? 'Your 7-day trial has ended, so billing starts when checkout completes.'
        : 'If you are eligible, choosing a plan starts your 7-day trial now. Monthly billing, or your prepaid year, starts when the trial ends.';

  if (planChoiceOnly) {
    return (
      <div className={`${styles.page} ${styles.upgradePage}`}>
        <header className={styles.upgradeIntro}>
          <p className={styles.eyebrow}>PaidQuick Pro</p>
          <h1>Choose your plan</h1>
          <p>{trialBillingCopy}</p>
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
              : activePrepaidYear
                ? getProStatusDisclosure('one_time', access?.proAccessEndsAt)
                : activeTrial
                  ? trialBillingCopy
                  : trialEnded
                    ? 'Your 7-day free trial has ended. No card was needed to start. Pro features are paused; your account data is saved and Free features keep working. Choose a plan below to resume Pro.'
                    : PRO_TRIAL_TERMS}
          </p>
          <p className={styles.trialNote}>{safetyCopy}</p>
          <HowToLink guide="trial-setup" />
        </div>

        <div className={styles.mockupStage}>
          <div className={styles.mockupGlow} aria-hidden="true" />
          <TapToPayDemo className={styles.tapDemo} />
        </div>
      </section>

      {proof ? <div className={styles.proof}>{proof}</div> : null}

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
