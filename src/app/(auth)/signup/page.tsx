// @polsia:user-owned — seeded by polsia/modules/better-auth; restyle freely.

import type { Metadata } from 'next';
import Link from 'next/link';
import styles from '@/components/custom/auth-pages.module.css';
import { HowToLink } from '@/components/custom/how-to-link';
import { SignUpForm } from '@/components/custom/sign-up-form';
import { SignupPlanGate } from '@/components/custom/signup-plan-gate';
import { UiLanguageProvider } from '@/components/custom/ui-language';
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card';
import {
  getPublicProPricingSummary,
  isProPlanKey,
  PRO_MONTHLY_PRICE_USD,
  PRO_TRIAL_LIMITS_DISCLOSURE,
  PRO_YEARLY_PRICE_USD,
  PRO_YEARLY_SAVINGS_PERCENT,
  type ProPlanKey,
} from '@/lib/business/pro';
import { hasValidReferralCookie } from '@/lib/business/referrals';
import { type UiCopy, uiCopy } from '@/lib/i18n/ui-copy';
import type { UiLanguage } from '@/lib/i18n/ui-language';
import { getUiLanguage } from '@/lib/i18n/ui-language-server';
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
    plan?: string | string[] | undefined;
    lang?: string | string[] | undefined;
  }>;
}

function SignupCardContents({
  plan,
  pricingSummary,
  language,
  copy,
  invited,
}: {
  plan: ProPlanKey | null;
  pricingSummary: string;
  language: UiLanguage;
  copy: UiCopy['auth'];
  invited: boolean;
}) {
  return (
    <>
      <CardHeader className={styles.cardHeader}>
        <p className={styles.cardEyebrow}>{copy.signupCardEyebrow}</p>
        <h1 className={styles.cardTitle}>{copy.signupTitle}</h1>
        <CardDescription className={styles.cardDescription}>
          {plan
            ? language === 'en'
              ? PRO_TRIAL_LIMITS_DISCLOSURE
              : copy.trialLimits
            : copy.signupFreeDescription}
        </CardDescription>
        {plan ? (
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            {pricingSummary} {copy.paymentsNote}
          </p>
        ) : null}
        {invited ? (
          <p className="mt-2 rounded-lg border border-primary/25 bg-primary/5 px-3 py-2 text-sm font-medium leading-6 text-foreground">
            {uiCopy(language).referral.signupInvite}
          </p>
        ) : null}
        <HowToLink
          guide="trial-setup"
          label={language === 'es' ? uiCopy('es').editor.howTo : undefined}
        />
      </CardHeader>
      <CardContent className={styles.cardContent}>
        <SignUpForm isTrialSignup={plan !== null} />
        <p className={styles.accountSwitch}>
          {copy.haveAccount}{' '}
          <Link href={plan ? `/login?plan=${plan}` : '/login'}>{copy.signIn}</Link>
        </p>
      </CardContent>
    </>
  );
}

export default async function SignupPage({ searchParams }: SignupPageProps) {
  const params = await searchParams;
  const plan = typeof params?.plan === 'string' && isProPlanKey(params.plan) ? params.plan : null;
  const language = await getUiLanguage(params?.lang);
  const copy = uiCopy(language).auth;
  // Visitors who arrived through a Refer & Earn link see the longer friend trial.
  const invited = await hasValidReferralCookie();
  const pricingSummary =
    language === 'en'
      ? getPublicProPricingSummary()
      : copy.pricingSummary(
          PRO_MONTHLY_PRICE_USD,
          PRO_YEARLY_PRICE_USD,
          PRO_YEARLY_SAVINGS_PERCENT,
        );

  return (
    <UiLanguageProvider initialLanguage={language}>
      <div className={styles.page} lang={language}>
        <main className={styles.main}>
          <section className={styles.story} aria-labelledby="signup-story-title">
            <p className={styles.eyebrow}>{copy.signupEyebrow}</p>
            <h2 id="signup-story-title" className={styles.storyTitle}>
              {copy.signupStoryTitle}
            </h2>
            <p className={styles.storyCopy}>{copy.signupStoryCopy}</p>
            <ol className={styles.steps}>
              <li>
                <span className={styles.stepNumber}>01</span>
                <span className={styles.stepText}>
                  <strong>{copy.signupStep1Title}</strong>
                  {copy.signupStep1Body}
                </span>
              </li>
              <li>
                <span className={styles.stepNumber}>02</span>
                <span className={styles.stepText}>
                  <strong>{copy.signupStep2Title}</strong>
                  {copy.signupStep2Body}
                </span>
              </li>
              <li>
                <span className={styles.stepNumber}>03</span>
                <span className={styles.stepText}>
                  <strong>{copy.signupStep3Title}</strong>
                  {copy.signupStep3Body}
                </span>
              </li>
            </ol>
          </section>

          <Card className={styles.card}>
            <SignupPlanGate plan={plan}>
              <SignupCardContents
                plan={plan}
                pricingSummary={pricingSummary}
                language={language}
                copy={copy}
                invited={invited}
              />
            </SignupPlanGate>
          </Card>
        </main>
      </div>
    </UiLanguageProvider>
  );
}
