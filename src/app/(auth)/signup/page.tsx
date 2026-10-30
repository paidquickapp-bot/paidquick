// @polsia:user-owned — seeded by polsia/modules/better-auth; restyle freely.

import type { Metadata } from 'next';
import Link from 'next/link';
import styles from '@/components/custom/auth-pages.module.css';
import { HowToLink } from '@/components/custom/how-to-link';
import { SignUpForm } from '@/components/custom/sign-up-form';
import { SignupPlanGate } from '@/components/custom/signup-plan-gate';
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card';
import {
  getPublicProPricingSummary,
  isHolidayDealAvailable,
  isProPlanKey,
  PRO_TRIAL_LIMITS_DISCLOSURE,
  type ProPlanKey,
} from '@/lib/business/pro';
import { seoMetadata } from '@/lib/seo';

export const metadata: Metadata = seoMetadata({
  title: 'Create your PaidQuick account',
  description: 'Create a PaidQuick account for invoices, estimates, and business tools.',
  path: '/signup',
  noindex: true,
});

export const dynamic = 'force-dynamic';

interface SignupPageProps {
  searchParams?: Promise<{
    offer?: string | string[] | undefined;
    plan?: string | string[] | undefined;
  }>;
}

function SignupCardContents({
  plan,
  pricingSummary,
  holidayAnnualOffer,
}: {
  plan: ProPlanKey | null;
  pricingSummary: string;
  holidayAnnualOffer: boolean;
}) {
  return (
    <>
      <CardHeader className={styles.cardHeader}>
        <p className={styles.cardEyebrow}>Create your account</p>
        <h1 className={styles.cardTitle}>
          Start your 7-day free Pro trial. No card needed. Choose a plan after the trial, or keep
          using the free invoice tools.
        </h1>
        <CardDescription className={styles.cardDescription}>
          {plan
            ? PRO_TRIAL_LIMITS_DISCLOSURE
            : 'Create your free account to make invoices, estimates, and budgets.'}
        </CardDescription>
        {plan ? (
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            {pricingSummary} PaidQuick never processes or holds payments; clients pay through your
            own Venmo, Cash App, PayPal, or Zelle account.
          </p>
        ) : null}
        <HowToLink guide="trial-setup" />
      </CardHeader>
      <CardContent className={styles.cardContent}>
        <SignUpForm isTrialSignup={plan !== null} />
        <p className={styles.accountSwitch}>
          Already have an account?{' '}
          <Link
            href={
              holidayAnnualOffer
                ? `/login?plan=annual&offer=holiday-2026&callbackURL=${encodeURIComponent('/signup?plan=annual&offer=holiday-2026')}`
                : plan
                  ? `/login?plan=${plan}`
                  : '/login'
            }
          >
            Sign in
          </Link>
        </p>
      </CardContent>
    </>
  );
}

export default async function SignupPage({ searchParams }: SignupPageProps) {
  const params = await searchParams;
  const plan = typeof params?.plan === 'string' && isProPlanKey(params.plan) ? params.plan : null;
  const holidayAnnualOffer =
    plan === 'annual' && params?.offer === 'holiday-2026' && isHolidayDealAvailable();
  const pricingSummary = getPublicProPricingSummary();

  return (
    <div className={styles.page}>
      <main className={styles.main}>
        <section className={styles.story} aria-labelledby="signup-story-title">
          <p className={styles.eyebrow}>A steadier way to get paid</p>
          <h2 id="signup-story-title" className={styles.storyTitle}>
            From a clear yes to a clear invoice.
          </h2>
          <p className={styles.storyCopy}>
            Keep estimates, client approvals, invoice details, and payment activity connected to the
            work you do.
          </p>
          <ol className={styles.steps}>
            <li>
              <span className={styles.stepNumber}>01</span>
              <span className={styles.stepText}>
                <strong>Save your business details</strong>
                Reuse your client and invoice information.
              </span>
            </li>
            <li>
              <span className={styles.stepNumber}>02</span>
              <span className={styles.stepText}>
                <strong>Make the next step easy to see</strong>
                Share estimates and invoices with clear terms.
              </span>
            </li>
            <li>
              <span className={styles.stepNumber}>03</span>
              <span className={styles.stepText}>
                <strong>Keep the month in view</strong>
                Track payment activity, expenses, and your budget.
              </span>
            </li>
          </ol>
        </section>

        <Card className={styles.card}>
          <SignupPlanGate plan={plan} holidayDeal={holidayAnnualOffer}>
            <SignupCardContents
              plan={plan}
              pricingSummary={pricingSummary}
              holidayAnnualOffer={holidayAnnualOffer}
            />
          </SignupPlanGate>
        </Card>
      </main>
    </div>
  );
}
