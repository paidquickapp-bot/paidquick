// @polsia:user-owned — friendly, dismissible next-step offers after a free PDF download.
'use client';

import { ArrowRight, Check, CircleCheck, UserPlus, X, Zap } from 'lucide-react';
import Link from 'next/link';
import posthog from 'posthog-js';
import { useEffect, useId, useRef, useState } from 'react';
import { markSaveAfterSignup } from '@/components/custom/free-invoice-save';
import { useUiCopy } from '@/components/custom/ui-language';
import { Button } from '@/components/ui/button';
import { useSession } from '@/lib/auth-client';
import { trackProductEvent } from '@/lib/business/product-events-client';
import { buildSignupPrefill, saveSignupPrefill } from '@/lib/business/signup-prefill';
import styles from './invoice-download-signup-prompt.module.css';

/** PostHog funnel step: fires only once PostHog has loaded (it is consent-gated). */
function captureSignupPromptEvent(event: string, properties?: Record<string, string>): void {
  try {
    if (posthog.__loaded) posthog.capture(event, properties);
  } catch {
    // Analytics must never affect the download flow.
  }
}

type SignupPromptEvent =
  | 'signup_prompt_shown'
  | 'signup_prompt_clicked'
  | 'signup_prompt_dismissed';

/** After-download prompt events: PostHog (consent-gated) plus first-party Admin > Event analytics. */
function trackSignupPromptEvent(event: SignupPromptEvent): void {
  captureSignupPromptEvent(event, { offer: 'save_client', variant: SIGNUP_PROMPT_VARIANT });
  try {
    void trackProductEvent(event, {
      metadata: { surface: 'invoice_download', variant: SIGNUP_PROMPT_VARIANT },
    });
  } catch {
    // Telemetry must never affect the download flow.
  }
}

/**
 * E5 wording approved Nov 14, 2026; v2 = full-card layout William approved Dec 8, 2026;
 * v3 = plain free account that saves this invoice (option 1, William Dec 16, 2026).
 */
export const SIGNUP_PROMPT_VARIANT = 'save_invoice_v3';
const SESSION_SHOWN_STORAGE_KEY = 'paidquick:invoice-download-signup-shown';

/** True once the prompt was already shown earlier in this browser session (at most once). */
export function wasSignupPromptShownThisSession(storage: Pick<Storage, 'getItem'> | null): boolean {
  try {
    return storage?.getItem(SESSION_SHOWN_STORAGE_KEY) === '1';
  } catch {
    return false;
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
/**
 * After-download "Save this invoice" offer (option 1, Dec 16, 2026): a plain free account (no
 * trial), then back to the filled-in invoice, which is saved automatically once.
 */
export const INVOICE_SAVE_CLIENT_SIGNUP_HREF = '/signup?from=invoice-save-invoice&next=%2Finvoice';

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
 * Shown under the download button after a guest's successful download: ONE next step, a free
 * account that saves this invoice (option 1: saved list, who still owes you, Mark paid, plain link).
 * Shows the invoice just made as a "Not paid yet" card, three plain benefits, and an email box
 * that carries the address to /signup through sessionStorage (never the URL).
 * Never blocks or delays the download; at most once per browser session; never for signed-in users.
 */
export function InvoiceDownloadSignupPrompt({
  downloaded,
  invoiceNumber,
  clientName,
  amount,
  businessName,
  businessContact,
}: {
  downloaded: boolean;
  invoiceNumber?: string;
  clientName?: string;
  /** The invoice total, already formatted with its currency (e.g. "$2,450.00"). */
  amount?: string;
  /** Typed on the invoice; carried to /signup through sessionStorage (never the URL). */
  businessName?: string;
  businessContact?: string;
}) {
  const { data: session, isPending } = useSession();
  const copy = useUiCopy().signupPrompt;
  const [dismissed, setDismissed] = useState(true);
  const initialEmail = buildSignupPrefill({ businessContact }).email ?? '';
  const [email, setEmail] = useState(initialEmail);
  const ctaRef = useRef<HTMLAnchorElement>(null);
  const emailId = useId();

  useEffect(() => {
    let sessionStore: Storage | null = null;
    try {
      sessionStore = window.sessionStorage;
    } catch {
      sessionStore = null;
    }
    if (wasSignupPromptShownThisSession(sessionStore)) {
      setDismissed(true);
      return;
    }
    try {
      setDismissed(isSignupPromptDismissed(window.localStorage.getItem(DISMISSAL_STORAGE_KEY)));
    } catch {
      setDismissed(false);
    }
  }, []);

  function dismiss() {
    trackSignupPromptEvent('signup_prompt_dismissed');
    try {
      window.localStorage.setItem(DISMISSAL_STORAGE_KEY, String(Date.now()));
    } catch {
      // Dismissal still applies for this page view.
    }
    setDismissed(true);
  }

  function saveAndContinue() {
    trackSignupPromptEvent('signup_prompt_clicked');
    let sessionStore: Storage | null = null;
    try {
      sessionStore = window.sessionStorage;
    } catch {
      sessionStore = null;
    }
    const typed = buildSignupPrefill({ businessName, businessContact: email });
    const fromInvoice = buildSignupPrefill({ businessName, businessContact });
    saveSignupPrefill(sessionStore, { ...fromInvoice, ...typed });
    markSaveAfterSignup(sessionStore);
  }

  const visible = downloaded && !isPending && !session?.user && !dismissed;
  useEffect(() => {
    if (!visible) return;
    try {
      window.sessionStorage.setItem(SESSION_SHOWN_STORAGE_KEY, '1');
    } catch {
      // Without session storage the prompt can show again after a reload; that is acceptable.
    }
    trackSignupPromptEvent('signup_prompt_shown');
  }, [visible]);

  if (!visible) return null;

  const client = clientName?.trim() || copy.clientFallback;
  const number = invoiceNumber?.trim();
  const total = amount?.trim();
  const downloadedDetails = [number ? `#${number.replace(/^#/, '')}` : '', total]
    .filter(Boolean)
    .join(' · ');
  const benefits = [copy.benefitOwed, copy.benefitLink, copy.benefitNoRetyping(clientName ?? '')];

  return (
    <section className={styles.prompt} aria-label={copy.aria}>
      <div className={styles.header}>
        <p className={styles.downloaded}>
          <CircleCheck aria-hidden="true" className={styles.downloadedIcon} />
          <span>
            <strong>{copy.downloadedTitle}</strong>
            {downloadedDetails ? ` · ${downloadedDetails}` : null}
          </span>
        </p>
        <button
          type="button"
          className={styles.dismiss}
          onClick={dismiss}
          aria-label={copy.dismiss}
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      </div>

      <h2 className={styles.heroTitle}>{copy.saveClientTitle}</h2>

      <div className={styles.clientCard}>
        <div className={styles.clientInfo}>
          <p className={styles.clientName}>{client}</p>
          {number ? <p className={styles.clientMeta}>#{number.replace(/^#/, '')}</p> : null}
        </div>
        <div className={styles.clientAmount}>
          {total ? <p className={styles.clientTotal}>{total}</p> : null}
          <span className={styles.unpaid}>{copy.notPaidYet}</span>
        </div>
      </div>

      <ul className={styles.benefits}>
        {benefits.map((benefit) => (
          <li key={benefit}>
            <Check aria-hidden="true" className={styles.benefitIcon} />
            <span>{benefit}</span>
          </li>
        ))}
      </ul>

      <form
        className={styles.signupForm}
        onSubmit={(event) => {
          event.preventDefault();
          ctaRef.current?.click();
        }}
      >
        <label htmlFor={emailId} className={styles.emailLabel}>
          {copy.emailLabel}
        </label>
        <input
          id={emailId}
          type="email"
          inputMode="email"
          autoComplete="email"
          className={styles.emailInput}
          placeholder={copy.emailPlaceholder}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <Button asChild className={styles.saveButton}>
          <Link
            ref={ctaRef}
            href={INVOICE_SAVE_CLIENT_SIGNUP_HREF}
            data-paidquick-funnel="free-account-cta"
            onClick={saveAndContinue}
          >
            {copy.saveClientCta}
          </Link>
        </Button>
        <p className={styles.saveNote}>{copy.saveClientNote}</p>
        <button type="button" className={styles.noThanks} onClick={dismiss}>
          {copy.noThanks}
        </button>
      </form>
    </section>
  );
}
