// @polsia:user-owned — seeded by polsia/modules/better-auth; restyle freely.

import type { Metadata } from 'next';
import Link from 'next/link';
import styles from '@/components/custom/auth-pages.module.css';
import { SignInForm } from '@/components/custom/sign-in-form';
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card';
import { isHolidayDealAvailable, isProPlanKey } from '@/lib/business/pro';
import { seoMetadata } from '@/lib/seo';

export const metadata: Metadata = seoMetadata({
  title: 'Sign in | PaidQuick',
  description: 'Sign in to your PaidQuick account.',
  path: '/login',
  noindex: true,
});

interface LoginPageProps {
  searchParams?: Promise<{
    offer?: string | string[] | undefined;
    plan?: string | string[] | undefined;
    reset?: string | string[] | undefined;
  }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const resetSucceeded = params?.reset === 'success';
  const plan = typeof params?.plan === 'string' && isProPlanKey(params.plan) ? params.plan : null;
  const holidayAnnualOffer =
    plan === 'annual' && params?.offer === 'holiday-2026' && isHolidayDealAvailable();

  return (
    <div className={styles.page}>
      <main className={styles.main}>
        <section className={styles.story} aria-labelledby="login-story-title">
          <p className={styles.eyebrow}>PaidQuick Pro</p>
          <h2 id="login-story-title" className={styles.storyTitle}>
            Keep each next step clear.
          </h2>
          <p className={styles.storyCopy}>
            Pick up your client work with estimates, optional deposits, invoices, and payment
            tracking together in one workspace.
          </p>
          <ol className={styles.steps}>
            <li>
              <span className={styles.stepNumber}>01</span>
              <span className={styles.stepText}>
                <strong>Write the estimate</strong>
                Set the scope and terms before work begins.
              </span>
            </li>
            <li>
              <span className={styles.stepNumber}>02</span>
              <span className={styles.stepText}>
                <strong>Get a clear decision</strong>
                Let your client review and approve online.
              </span>
            </li>
            <li>
              <span className={styles.stepNumber}>03</span>
              <span className={styles.stepText}>
                <strong>Move accepted work forward</strong>
                Convert the estimate into an invoice when it is accepted.
              </span>
            </li>
          </ol>
        </section>

        <Card className={styles.card}>
          <CardHeader className={styles.cardHeader}>
            <p className={styles.cardEyebrow}>Your workspace</p>
            <h1 className={styles.cardTitle}>Welcome back</h1>
            <CardDescription className={styles.cardDescription}>
              Sign in to continue with your invoices, estimates, and saved business details.
            </CardDescription>
          </CardHeader>
          <CardContent className={styles.cardContent}>
            {resetSucceeded ? (
              <output className={styles.successNotice} aria-live="polite">
                Your password was reset. Sign in with your new password.
              </output>
            ) : null}
            <SignInForm />
            <p className={styles.accountSwitch}>
              Don&apos;t have an account?{' '}
              <Link
                href={
                  holidayAnnualOffer
                    ? '/signup?plan=annual&offer=holiday-2026'
                    : plan
                      ? `/signup?plan=${plan}`
                      : '/signup'
                }
              >
                Create one
              </Link>
            </p>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
