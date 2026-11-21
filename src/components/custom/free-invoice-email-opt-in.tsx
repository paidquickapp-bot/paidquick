// @polsia:user-owned — optional, unchecked email opt-in at the free invoice download.
// Saves consent (email, time, page, language), then emails a copy of the invoice through the
// existing verified guest flow (confirmation link first, then the PDF; William approved
// Nov 20, 2026). Tips emails are NOT sent from here. It never blocks or delays the PDF.
'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { useUiCopy, useUiLanguage } from '@/components/custom/ui-language';
import { apiFetch } from '@/lib/api-client';
import { getProductVisitorId, trackProductEvent } from '@/lib/business/product-events-client';
import {
  FREE_INVOICE_OPT_IN_TEXT,
  freeInvoiceOptInResponseSchema,
} from '@/lib/contracts/free-invoice-opt-in';
import {
  guestInvoiceChallengeResponseSchema,
  guestInvoiceEmailSchema,
} from '@/lib/contracts/guest-invoice';
import type { DocumentSpec } from '@/lib/pdf/schema';
import styles from './free-invoice-email-opt-in.module.css';

type SaveState = 'idle' | 'saving' | 'saved' | 'error';

function createRequestToken(): string {
  return Array.from(globalThis.crypto.getRandomValues(new Uint8Array(32)), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');
}

interface FreeInvoiceEmailOptInProps {
  documentSpec: DocumentSpec;
  fileName: string;
  /**
   * Goes up by one after each successful free download. A ticked box with an email saves and
   * requests the copy then; once the invoice has downloaded, the Send button does the same.
   */
  downloadCount: number;
}

/** Page path only (no query string, so no names or emails ever reach the stored value). */
export function optInSourcePage(pathname: string): string {
  const clean = pathname.replace(/[^A-Za-z0-9/_-]/g, '').slice(0, 200);
  return clean.startsWith('/') ? clean : '/invoice';
}

export function FreeInvoiceEmailOptIn({
  documentSpec,
  fileName,
  downloadCount,
}: FreeInvoiceEmailOptInProps) {
  const t = useUiCopy().editor;
  const { language } = useUiLanguage();
  const id = useId();
  const [checked, setChecked] = useState(false);
  const [email, setEmail] = useState('');
  const [state, setState] = useState<SaveState>('idle');
  const [message, setMessage] = useState<string | null>(null);
  const savedEmailRef = useRef<string | null>(null);
  const latest = useRef({ checked, email, documentSpec, fileName, language, downloadCount });
  latest.current = { checked, email, documentSpec, fileName, language, downloadCount };

  async function save(): Promise<void> {
    const current = latest.current;
    if (!current.checked) return;
    const parsed = guestInvoiceEmailSchema.safeParse(current.email);
    if (!parsed.success) {
      setState('error');
      setMessage(t.optInInvalid);
      return;
    }
    if (savedEmailRef.current === parsed.data) return;
    // The copy is only requested for an invoice that has downloaded (complete and valid).
    if (current.downloadCount < 1) return;
    setState('saving');
    setMessage(null);
    const visitorId = getProductVisitorId() ?? undefined;
    try {
      await apiFetch('/api/free-invoice/opt-in', {
        method: 'POST',
        body: JSON.stringify({
          email: parsed.data,
          consent: true,
          language: current.language === 'es' ? 'es' : 'en',
          sourcePage: optInSourcePage(window.location.pathname),
          visitorId,
          documentSpec: current.documentSpec,
          fileName: current.fileName,
        }),
        schema: freeInvoiceOptInResponseSchema,
      });
      // Same anti-abuse step as "Email me a copy": a confirmation link first, then the PDF.
      const challenge = await apiFetch('/api/guest-invoice/challenge', {
        method: 'POST',
        body: JSON.stringify({
          email: parsed.data,
          documentSpec: current.documentSpec,
          fileName: current.fileName,
          visitorId,
          marketingOptIn: true,
          requestToken: createRequestToken(),
        }),
        schema: guestInvoiceChallengeResponseSchema,
      });
      void trackProductEvent('email_entered', { dedupeHint: 'invoice-email-entered' });
      savedEmailRef.current = parsed.data;
      setState('saved');
      setMessage(t.optInCheckEmail(challenge.emailMasked));
    } catch {
      setState('error');
      setMessage(t.optInError);
    }
  }

  // After a successful download, a ticked box with an email is saved without another tap.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs once per completed download.
  useEffect(() => {
    if (downloadCount > 0 && latest.current.checked && latest.current.email.trim()) {
      void save();
    }
  }, [downloadCount]);

  const label = FREE_INVOICE_OPT_IN_TEXT[language === 'es' ? 'es' : 'en'];
  return (
    <div className={styles.optIn}>
      <label className={styles.checkboxLabel} htmlFor={`${id}-box`}>
        <input
          id={`${id}-box`}
          type="checkbox"
          checked={checked}
          onChange={(event) => {
            setChecked(event.target.checked);
            setMessage(null);
            if (state !== 'saved') setState('idle');
          }}
        />
        <span>{label}</span>
      </label>
      {checked && state !== 'saved' ? (
        <form
          className={styles.emailRow}
          onSubmit={(event) => {
            event.preventDefault();
            void save();
          }}
        >
          <label className="sr-only" htmlFor={`${id}-email`}>
            {t.optInEmailLabel}
          </label>
          <input
            id={`${id}-email`}
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              if (state === 'error') {
                setState('idle');
                setMessage(null);
              }
            }}
            aria-invalid={state === 'error'}
            aria-describedby={message ? `${id}-message` : undefined}
            disabled={state === 'saving'}
          />
          {downloadCount > 0 ? (
            <button type="submit" disabled={state === 'saving'}>
              {state === 'saving' ? t.optInSaving : t.optInSave}
            </button>
          ) : null}
        </form>
      ) : null}
      {message ? (
        <p
          id={`${id}-message`}
          className={state === 'error' ? styles.error : styles.saved}
          role={state === 'error' ? 'alert' : 'status'}
        >
          {message}
        </p>
      ) : null}
    </div>
  );
}
