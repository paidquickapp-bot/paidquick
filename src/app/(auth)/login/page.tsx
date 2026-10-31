// @polsia:user-owned — seeded by polsia/modules/better-auth; restyle freely.

import type { Metadata } from 'next';
import Link from 'next/link';
import styles from '@/components/custom/auth-pages.module.css';
import { SignInForm } from '@/components/custom/sign-in-form';
import { UiLanguageProvider } from '@/components/custom/ui-language';
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card';
import { isProPlanKey } from '@/lib/business/pro';
import { uiCopy } from '@/lib/i18n/ui-copy';
import { getUiLanguage } from '@/lib/i18n/ui-language-server';
import { seoMetadata } from '@/lib/seo';

export const metadata: Metadata = seoMetadata({
  title: 'Sign in | PaidQuick',
  description: 'Sign in to your PaidQuick account.',
  path: '/login',
  noindex: true,
});

interface LoginPageProps {
  searchParams?: Promise<{
    plan?: string | string[] | undefined;
    reset?: string | string[] | undefined;
    lang?: string | string[] | undefined;
    next?: string | string[] | undefined;
  }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const resetSucceeded = params?.reset === 'success';
  const plan = typeof params?.plan === 'string' && isProPlanKey(params.plan) ? params.plan : null;
  const language = await getUiLanguage(params?.lang);
  const copy = uiCopy(language).auth;
  const next =
    typeof params?.next === 'string' && /^\/dashboard(?:\/[a-z-]+)?$/.test(params.next)
      ? params.next
      : null;
  const signupParams = new URLSearchParams();
  if (plan) signupParams.set('plan', plan);
  if (next) signupParams.set('next', next);
  const signupHref = signupParams.size ? `/signup?${signupParams.toString()}` : '/signup';

  return (
    <UiLanguageProvider initialLanguage={language}>
      <div className={styles.page} lang={language}>
        <main className={styles.main}>
          <section className={styles.story} aria-labelledby="login-story-title">
            <p className={styles.eyebrow}>{copy.loginEyebrow}</p>
            <h2 id="login-story-title" className={styles.storyTitle}>
              {copy.loginStoryTitle}
            </h2>
            <p className={styles.storyCopy}>{copy.loginStoryCopy}</p>
            <ol className={styles.steps}>
              <li>
                <span className={styles.stepNumber}>01</span>
                <span className={styles.stepText}>
                  <strong>{copy.loginStep1Title}</strong>
                  {copy.loginStep1Body}
                </span>
              </li>
              <li>
                <span className={styles.stepNumber}>02</span>
                <span className={styles.stepText}>
                  <strong>{copy.loginStep2Title}</strong>
                  {copy.loginStep2Body}
                </span>
              </li>
              <li>
                <span className={styles.stepNumber}>03</span>
                <span className={styles.stepText}>
                  <strong>{copy.loginStep3Title}</strong>
                  {copy.loginStep3Body}
                </span>
              </li>
            </ol>
          </section>

          <Card className={styles.card}>
            <CardHeader className={styles.cardHeader}>
              <p className={styles.cardEyebrow}>{copy.loginCardEyebrow}</p>
              <h1 className={styles.cardTitle}>{copy.loginTitle}</h1>
              <CardDescription className={styles.cardDescription}>
                {copy.loginDescription}
              </CardDescription>
            </CardHeader>
            <CardContent className={styles.cardContent}>
              {resetSucceeded ? (
                <output className={styles.successNotice} aria-live="polite">
                  {copy.resetSucceeded}
                </output>
              ) : null}
              <SignInForm />
              <p className={styles.accountSwitch}>
                {copy.noAccount}{' '}
                <Link href={signupHref}>{copy.createOne}</Link>
              </p>
            </CardContent>
          </Card>
        </main>
      </div>
    </UiLanguageProvider>
  );
}
