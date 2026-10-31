// @polsia:user-owned — friendly, dismissible signup invitation after a free PDF download.
'use client';

import { X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { useSession } from '@/lib/auth-client';
import styles from './invoice-download-signup-prompt.module.css';

const DISMISSAL_STORAGE_KEY = 'paidquick:invoice-download-signup-dismissed-at';
const DISMISSAL_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;

export const INVOICE_SIGNUP_HREF = '/signup?from=invoice';

export function isSignupPromptDismissed(value: string | null, now = Date.now()): boolean {
  if (!value) return false;
  const dismissedAt = Number(value);
  return Number.isFinite(dismissedAt) && now < dismissedAt + DISMISSAL_COOLDOWN_MS;
}

/** Shown under the download button after a guest's successful download. Never blocks the page. */
export function InvoiceDownloadSignupPrompt({ downloaded }: { downloaded: boolean }) {
  const { data: session, isPending } = useSession();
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

  if (!downloaded || isPending || session?.user || dismissed) return null;

  return (
    <output className={styles.prompt} aria-label="Free account invitation">
      <div className={styles.copy}>
        <p className={styles.title}>Your PDF is downloading.</p>
        <p>Save this invoice and your client details for next time — create a free account.</p>
      </div>
      <div className={styles.actions}>
        <Button asChild size="sm">
          <Link href={INVOICE_SIGNUP_HREF}>Create free account</Link>
        </Button>
        <button
          type="button"
          className={styles.dismiss}
          onClick={dismiss}
          aria-label="Dismiss free account invitation"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      </div>
    </output>
  );
}
