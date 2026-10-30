// @polsia:user-owned — post-download signup conversion prompt.
'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { useSession } from '@/lib/auth-client';
import styles from './invoice-download-signup-prompt.module.css';

const DISMISSAL_STORAGE_KEY = 'paidquick:invoice-download-signup-dismissed';

export function InvoiceDownloadSignupPrompt({ downloaded }: { downloaded: boolean }) {
  const { data: session, isPending } = useSession();
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    setDismissed(window.localStorage.getItem(DISMISSAL_STORAGE_KEY) === 'true');
  }, []);

  function dismiss() {
    window.localStorage.setItem(DISMISSAL_STORAGE_KEY, 'true');
    setDismissed(true);
  }

  if (!downloaded || isPending || session?.user || dismissed) return null;

  return (
    <output className={styles.prompt} aria-label="Free account invitation">
      <div className={styles.copy}>
        <p className={styles.title}>No signup needed to start.</p>
        <p>
          A free account includes the invoice generator, PDF downloads, three invoice templates, and
          the budget planner.
        </p>
      </div>
      <div className={styles.actions}>
        <Button asChild size="sm">
          <Link href="/signup">Create free account</Link>
        </Button>
        <button type="button" className={styles.dismiss} onClick={dismiss}>
          No thanks
        </button>
      </div>
    </output>
  );
}
