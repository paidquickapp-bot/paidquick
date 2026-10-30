// @polsia:user-owned — focused, noindex invoice-first campaign landing page.

import { Check } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { InvoiceEditor } from '@/components/custom/invoice-editor';
import { Button } from '@/components/ui/button';
import { isHolidayDealAvailable, PRO_TRIAL_LIMITS_DISCLOSURE } from '@/lib/business/pro';
import { seoMetadata } from '@/lib/seo';
import styles from './start-page.module.css';

export const metadata: Metadata = seoMetadata({
  title: 'Get Paid Faster With a Free Invoice',
  description: 'Start a clear invoice for free. No account is needed to begin.',
  path: '/start',
  noindex: true,
});

export const dynamic = 'force-dynamic';

const proBenefits = [
  'Client-approved estimates',
  'Deposits and hosted invoices',
  'Reminders and payment activity',
] as const;

const attributionKeys = [
  'fbclid',
  'ttclid',
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_content',
  'utm_term',
] as const;

interface StartPageProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

function signupHref(params: Record<string, string | string[] | undefined> | undefined): string {
  const query = new URLSearchParams({ plan: 'monthly' });
  for (const key of attributionKeys) {
    const value = params?.[key];
    if (typeof value === 'string' && value) query.set(key, value);
  }
  return `/signup?${query.toString()}`;
}

export default async function StartPage({ searchParams }: StartPageProps) {
  const params = await searchParams;
  const trialSignupHref = signupHref(params);
  const holidayDealAvailable = isHolidayDealAvailable();

  return (
    <main className={styles.page}>
      <header className={styles.brandBar}>
        <span className={styles.brandMark} aria-hidden="true">
          P
        </span>
        <span className={styles.brandName}>PaidQuick</span>
        <span className={styles.brandDescriptor}>Free invoice maker</span>
      </header>

      <section className={styles.hero} aria-labelledby="start-title">
        <p className={styles.eyebrow}>For independent work</p>
        <h1 id="start-title">
          {holidayDealAvailable
            ? 'Holiday Deal: $5/month, locked in for life'
            : 'Get paid faster, starting with a free invoice.'}
        </h1>
        {holidayDealAvailable ? (
          <>
            <p className={styles.lead}>
              Or $39 one-time for 1 year. Renew at $90/year only if you choose. No auto-renewal.
            </p>
            <p className={styles.holidayComparison}>
              Regular pricing: $9/month or $90/year. 7-day free trial, no card needed. Ends Dec 31.
            </p>
          </>
        ) : (
          <>
            <p className={styles.lead}>
              Draft and preview an invoice without an account. Verify your email only when you want
              the PDF sent to you.
            </p>
            <p className={styles.regularPricing}>
              After your 7-day free trial, choose $9/month or $90/year.
            </p>
          </>
        )}
        <Button asChild size="lg" className={styles.trialButton}>
          <Link data-paidquick-funnel="free-trial-cta" href={trialSignupHref}>
            Start my 7-day free trial, no card needed
          </Link>
        </Button>
        <p className={styles.trialDisclosure}>{PRO_TRIAL_LIMITS_DISCLOSURE}</p>
        <p className={styles.trialDisclosure}>
          PaidQuick never processes or holds payments; clients pay through your own Venmo, Cash App,
          PayPal, or Zelle account.
        </p>
        <ul className={styles.benefits} aria-label="PaidQuick Pro benefits">
          {proBenefits.map((benefit) => (
            <li key={benefit}>
              <Check aria-hidden="true" size={17} />
              <span>{benefit}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.invoiceSection} aria-labelledby="invoice-heading">
        <div className={styles.sectionHeading}>
          <p className={styles.sectionEyebrow}>Start here</p>
          <h2 id="invoice-heading">Make your free invoice</h2>
        </div>
        <InvoiceEditor compactStart />
        <p className={styles.helpLink}>
          Need a hand? <Link href="/help#free-invoice">Read the free invoice guide</Link>.
        </p>
      </section>
    </main>
  );
}
