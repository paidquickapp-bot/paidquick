// @polsia:user-owned — phone-first pieces shared by the paid-ad landing pages (/start, /tiktok).
//
// The first phone screen must reach the invoice form, so the intro is one short heading and one
// line, and the Pro pitch sits below the form. No images or extra scripts above the fold.
'use client';

import { Check } from 'lucide-react';
import Link from 'next/link';
import { useUiCopy } from '@/components/custom/ui-language';
import styles from './ad-landing.module.css';

export const AD_LANDING_FORM_ID = 'make-invoice';

const attributionKeys = [
  'fbclid',
  'ttclid',
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_content',
  'utm_term',
] as const;

/** Pro trial signup link that keeps the ad click's attribution parameters. */
export function adLandingTrialHref(
  params: Record<string, string | string[] | undefined> | undefined,
): string {
  const query = new URLSearchParams({ plan: 'monthly' });
  for (const key of attributionKeys) {
    const value = params?.[key];
    if (typeof value === 'string' && value) query.set(key, value);
  }
  return `/signup?${query.toString()}`;
}

/** Brand bar + one heading + one line. Kept short so the form starts on the first phone screen. */
export function AdLandingIntro() {
  const copy = useUiCopy().startPage;
  return (
    <>
      <header className={styles.brandBar}>
        <span className={styles.brandMark} aria-hidden="true">
          P
        </span>
        <span className={styles.brandName}>PaidQuick</span>
        <span className={styles.brandDescriptor}>{copy.brandDescriptor}</span>
      </header>
      <div className={styles.intro}>
        <h1 id={`${AD_LANDING_FORM_ID}-title`}>{copy.title}</h1>
        <p className={styles.lead}>{copy.lead}</p>
      </div>
    </>
  );
}

/** The optional Pro trial pitch, placed after the free invoice form. */
export function AdLandingProOffer({ trialHref }: { trialHref: string }) {
  const copy = useUiCopy().startPage;
  return (
    <section className={styles.proOffer} aria-labelledby="ad-landing-pro-title">
      <p className={styles.eyebrow}>{copy.proEyebrow}</p>
      <h2 id="ad-landing-pro-title">{copy.proTitle}</h2>
      <p className={styles.proBody}>{copy.proBody}</p>
      <ul className={styles.benefits}>
        {[copy.benefitPay, copy.benefitEstimates, copy.benefitReminders].map((benefit) => (
          <li key={benefit}>
            <Check aria-hidden="true" size={16} />
            <span>{benefit}</span>
          </li>
        ))}
      </ul>
      <Link className={styles.trialButton} data-paidquick-funnel="free-trial-cta" href={trialHref}>
        {copy.trialCta}
      </Link>
      <p className={styles.pricing}>{copy.pricing}</p>
      <p className={styles.disclosure}>{copy.trialLimits}</p>
    </section>
  );
}

export function AdLandingHelp() {
  const copy = useUiCopy().startPage;
  return (
    <p className={styles.helpLink}>
      {copy.helpPrefix} <Link href="/help#free-invoice">{copy.helpLink}</Link>
    </p>
  );
}
