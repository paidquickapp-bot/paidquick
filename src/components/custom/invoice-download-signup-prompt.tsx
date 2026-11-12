// @polsia:user-owned — friendly, dismissible next-step offers after a free PDF download.
'use client';

import { ArrowRight, UserPlus, X, Zap } from 'lucide-react';
import Link from 'next/link';
import posthog from 'posthog-js';
import { useEffect, useState } from 'react';
import { useUiCopy } from '@/components/custom/ui-language';
import { Button } from '@/components/ui/button';
import { useSession } from '@/lib/auth-client';
import styles from './invoice-download-signup-prompt.module.css';

/** PostHog funnel step: fires only once PostHog has loaded (it is consent-gated). */
function captureSignupPromptEvent(event: string, properties?: Record<string, string>): void {
  try {
    if (posthog.__loaded) posthog.capture(event, properties);
  } catch {
    // Analytics must never affect the download flow.
  }
}

const DISMISSAL_STORAGE_KEY = 'paidquick:invoice-download-signup-dismissed-at';
const DISMISSAL_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;

/** Offer (a): a free account that remembers the business and client. */
export const INVOICE_SIGNUP_HREF = '/signup?from=invoice';
/** Offer (b): the no-card Pro trial (the signup page starts it for `plan=monthly`). */
export const INVOICE_TRIAL_SIGNUP_HREF = '/signup?plan=monthly&from=invoice';
/** After-download offer: start the no-card trial, then come straight back to this invoice. */
export const INVOICE_PAY_LINK_TRIAL_HREF = '/signup?plan=monthly&from=invoice&next=%2Finvoice';

export function isSignupPromptDismissed(value: string | null, now = Date.now()): boolean {
  if (!value) return false;
  const dismissedAt = Number(value);
  return Number.isFinite(dismissedAt) && now < dismissedAt + DISMISSAL_COOLDOWN_MS;
}

/**
 * The two next steps after a free invoice: save the client with a free account, or try
 * Pro's tap-to-pay invoice links. Also reused inside the "Email me a copy" dialog.
 */
export function InvoiceUpgradeOffers({ compact = false }: { compact?: boolean }) {
  const copy = useUiCopy().signupPrompt;
  return (
    <div className={compact ? `${styles.offers} ${styles.offersCompact}` : styles.offers}>
      <div className={styles.offer}>
        <p className={styles.offerTitle}>
          <UserPlus aria-hidden="true" className={styles.offerIcon} />
          {copy.saveTitle}
        </p>
        <p className={styles.offerBody}>{copy.saveBody}</p>
        <Button asChild size="sm" variant="outline" className={styles.offerButton}>
          <Link
            href={INVOICE_SIGNUP_HREF}
            onClick={() =>
              captureSignupPromptEvent('signup_prompt_clicked', { offer: 'free_account' })
            }
          >
            {copy.saveCta}
          </Link>
        </Button>
      </div>
      <div className={`${styles.offer} ${styles.offerPro}`}>
        <p className={styles.offerTitle}>
          <Zap aria-hidden="true" className={styles.offerIcon} />
          {copy.proTitle}
        </p>
        <p className={styles.offerBody}>{copy.proBody}</p>
        <Button asChild size="sm" className={styles.offerButton}>
          <Link
            href={INVOICE_TRIAL_SIGNUP_HREF}
            data-paidquick-funnel="free-trial-cta"
            onClick={() =>
              captureSignupPromptEvent('signup_prompt_clicked', { offer: 'pro_trial' })
            }
          >
            {copy.proCta}
            <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
        <p className={styles.offerNote}>{copy.proNote}</p>
      </div>
    </div>
  );
}

/**
 * Shown under the download button after a guest's successful download: ONE next step tied to
 * the invoice they just made (send it as a pay link with automatic reminders). Never blocks.
 */
export function InvoiceDownloadSignupPrompt({
  downloaded,
  invoiceNumber = '',
  clientName = '',
}: {
  downloaded: boolean;
  invoiceNumber?: string;
  clientName?: string;
}) {
  const { data: session, isPending } = useSession();
  const copy = useUiCopy().signupPrompt;
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    try {
      setDismissed(isSignupPromptDismissed(window.localStorage.getItem(DISMISSAL_STORAGE_KEY)));
    } catch {
      setDismissed(false);
    }
  }, []);

  function dismiss() {
    try {
      window.localStorage.setItem(DISMISSAL_STORAGE_KEY, String(Date.now()));
    } catch {
      // Dismissal still applies for this page view.
    }
    setDismissed(true);
  }

  const visible = downloaded && !isPending && !session?.user && !dismissed;
  useEffect(() => {
    if (visible) captureSignupPromptEvent('signup_prompt_shown');
  }, [visible]);

  if (!visible) return null;

  return (
    <section className={styles.prompt} aria-label={copy.aria}>
      <div className={styles.header}>
        <p className={styles.title}>{copy.title}</p>
        <button
          type="button"
          className={styles.dismiss}
          onClick={dismiss}
          aria-label={copy.dismiss}
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      </div>
      <div className={`${styles.offer} ${styles.offerPro}`}>
        <p className={styles.offerTitle}>
          <Zap aria-hidden="true" className={styles.offerIcon} />
          {copy.nextTitle(invoiceNumber)}
        </p>
        <p className={styles.offerBody}>{copy.nextBody(clientName)}</p>
        <Button asChild size="sm" className={styles.offerButton}>
          <Link
            href={INVOICE_PAY_LINK_TRIAL_HREF}
            data-paidquick-funnel="free-trial-cta"
            onClick={() =>
              captureSignupPromptEvent('signup_prompt_clicked', { offer: 'pay_link_trial' })
            }
          >
            {copy.nextCta}
            <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
        <p className={styles.offerNote}>{copy.nextNote}</p>
      </div>
    </section>
  );
}
