// @polsia:user-owned — email-link confirmation gate for anonymous invoice PDFs.
'use client';

import { Mail, RefreshCw, Send } from 'lucide-react';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { apiFetch } from '@/lib/api-client';
import { trackMetaEvent } from '@/lib/business/meta-pixel';
import { getProductVisitorId, trackProductEvent } from '@/lib/business/product-events-client';
import { trackTikTokEvent } from '@/lib/business/tiktok-pixel';
import {
  guestInvoiceChallengeResponseSchema,
  guestInvoiceEmailSchema,
} from '@/lib/contracts/guest-invoice';
import { FREE_INVOICE_LIMIT_MESSAGE } from '@/lib/contracts/invoice-usage';
import type { DocumentSpec } from '@/lib/pdf/schema';
import styles from './guest-invoice-pdf-gate.module.css';

type GatePhase = 'email' | 'requesting' | 'awaiting';
type RequestIdentity = { fingerprint: string; token: string };

interface GuestInvoicePdfGateProps {
  documentSpec: DocumentSpec;
  fileName: string;
  onRecipientEmail: (email: string) => void;
  onValidate: () => boolean;
}

function apiError(error: unknown, fallback: string): string {
  if (!(error instanceof Error) || !error.cause || typeof error.cause !== 'object') return fallback;
  const cause = error.cause as { error?: unknown };
  return typeof cause.error === 'string' ? cause.error : fallback;
}

function createRequestToken(): string {
  return Array.from(globalThis.crypto.getRandomValues(new Uint8Array(32)), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');
}

export function GuestInvoicePdfGate({
  documentSpec,
  fileName,
  onRecipientEmail,
  onValidate,
}: GuestInvoicePdfGateProps) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [emailMasked, setEmailMasked] = useState('your email address');
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [phase, setPhase] = useState<GatePhase>('email');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const submittingRef = useRef(false);
  const requestIdentityRef = useRef<RequestIdentity | null>(null);

  function openGate() {
    if (onValidate()) {
      setOpen(true);
      setError(null);
      setNotice(null);
    }
  }

  function reset() {
    setOpen(false);
    setEmail('');
    setMarketingOptIn(false);
    setToken(null);
    setEmailMasked('your email address');
    setExpiresAt(null);
    setPhase('email');
    setError(null);
    setNotice(null);
    requestIdentityRef.current = null;
  }

  async function requestLink() {
    if (submittingRef.current) return;
    const parsedEmail = guestInvoiceEmailSchema.safeParse(email);
    if (!parsedEmail.success) {
      setError(parsedEmail.error.issues[0]?.message ?? 'Enter a valid email address.');
      return;
    }

    const visitorId = getProductVisitorId();
    const fingerprint = JSON.stringify({
      email: parsedEmail.data,
      documentSpec,
      fileName,
      marketingOptIn,
      visitorId,
    });
    const previousIdentity = requestIdentityRef.current;
    const requestToken =
      previousIdentity?.fingerprint === fingerprint ? previousIdentity.token : createRequestToken();
    requestIdentityRef.current = { fingerprint, token: requestToken };
    const initialRequest = token === null;
    submittingRef.current = true;
    setPhase('requesting');
    setError(null);
    setNotice(null);
    void trackProductEvent('email_entered', { dedupeHint: 'invoice-email-entered' });
    try {
      const response = await apiFetch('/api/guest-invoice/challenge', {
        method: 'POST',
        body: JSON.stringify({
          email: parsedEmail.data,
          documentSpec,
          fileName,
          visitorId,
          marketingOptIn,
          requestToken,
        }),
        schema: guestInvoiceChallengeResponseSchema,
      });
      setToken(response.token);
      setEmail(parsedEmail.data);
      setEmailMasked(response.emailMasked);
      setExpiresAt(response.expiresAt);
      setPhase('awaiting');
      setNotice('Confirmation link sent. It expires in 24 hours.');
      if (initialRequest) {
        trackTikTokEvent('SubmitForm', { content_name: 'free_invoice_email_request' });
        trackMetaEvent('Lead', { content_name: 'free_invoice_email_request' });
      }
    } catch (requestError) {
      setPhase('email');
      setError(apiError(requestError, 'We could not send the confirmation email. Try again.'));
    } finally {
      submittingRef.current = false;
    }
  }

  async function resendLink() {
    if (!token || submittingRef.current) return;
    submittingRef.current = true;
    setPhase('requesting');
    setError(null);
    setNotice(null);
    try {
      const response = await apiFetch('/api/guest-invoice/challenge', {
        method: 'POST',
        body: JSON.stringify({ email, documentSpec, fileName, token, marketingOptIn }),
        schema: guestInvoiceChallengeResponseSchema,
      });
      setToken(response.token);
      setEmailMasked(response.emailMasked);
      setExpiresAt(response.expiresAt);
      setPhase('awaiting');
      setNotice(
        'A new confirmation link was sent. It expires in 24 hours, and the previous link no longer works.',
      );
    } catch (resendError) {
      setPhase('awaiting');
      setError(apiError(resendError, 'We could not resend the confirmation email. Try again.'));
    } finally {
      submittingRef.current = false;
    }
  }

  const busy = phase === 'requesting';

  return (
    <>
      <Button type="button" variant="default" size="lg" className="w-full" onClick={openGate}>
        <Mail aria-hidden="true" />
        Email me this PDF - free
      </Button>
      <p className={styles.help}>
        Free: 3 invoice PDFs per month. Need more? Try PaidQuick Pro free for 7 days.
      </p>
      <Dialog
        open={open}
        onOpenChange={(nextOpen) => {
          if (nextOpen) setOpen(true);
          else if (!busy) reset();
        }}
      >
        <DialogContent className="max-h-[calc(100vh-2rem)] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {phase === 'awaiting' ? 'Check your email to finish' : 'Email your free invoice'}
            </DialogTitle>
            <DialogDescription id="guest-invoice-email-help">
              We email the PDF so you have a copy. No account needed.
            </DialogDescription>
          </DialogHeader>

          {phase === 'email' || phase === 'requesting' ? (
            <form
              className={styles.form}
              onSubmit={(event) => {
                event.preventDefault();
                void requestLink();
              }}
            >
              <label htmlFor="guest-invoice-email">Email address</label>
              <Input
                id="guest-invoice-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setError(null);
                  onRecipientEmail(event.target.value);
                }}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? 'guest-invoice-error' : 'guest-invoice-email-help'}
                placeholder="you@example.com"
                disabled={busy}
              />
              <fieldset className={styles.marketingFieldset}>
                <legend>Optional PaidQuick product updates</legend>
                <label className={styles.checkboxLabel} htmlFor="guest-invoice-marketing-opt-in">
                  <input
                    id="guest-invoice-marketing-opt-in"
                    type="checkbox"
                    checked={marketingOptIn}
                    onChange={(event) => setMarketingOptIn(event.target.checked)}
                    disabled={busy}
                  />
                  <span>
                    Yes, send me occasional PaidQuick tips and product/upgrade updates. This is
                    optional and separate from email verification and PDF delivery; the free PDF
                    allowance does not depend on this choice.
                  </span>
                </label>
              </fieldset>
              {error ? (
                <>
                  <p id="guest-invoice-error" className={styles.error} role="alert">
                    {error}
                  </p>
                  {error === FREE_INVOICE_LIMIT_MESSAGE ? (
                    <Button asChild type="button" size="sm">
                      <Link href="/signup?plan=monthly">Start 7-day Pro trial</Link>
                    </Button>
                  ) : null}
                </>
              ) : null}
              <Button type="submit" disabled={busy}>
                {busy ? (
                  <RefreshCw className="animate-spin" aria-hidden="true" />
                ) : (
                  <Send aria-hidden="true" />
                )}
                {busy ? 'Sending link…' : 'Send confirmation link'}
              </Button>
            </form>
          ) : null}

          {phase === 'awaiting' ? (
            <div className={styles.form}>
              <output className={styles.status}>
                <Mail aria-hidden="true" />
                <span>Check {emailMasked} for your confirmation link.</span>
              </output>
              <p className={styles.help}>
                The verified PDF will be emailed to <strong>{email}</strong>.
              </p>
              <p className={styles.help}>
                Don’t see it within a minute? Check your Spam or Promotions folder and mark it Not
                spam.
              </p>
              <p className={styles.help}>
                Your invoice is ready to email. Verify your email address and we'll send your free
                invoice PDF automatically.
              </p>
              <p className={styles.help}>
                The link expires after 24 hours and works once. Before it is used, this browser
                cannot access the invoice PDF.
              </p>
              {notice ? (
                <output className={styles.notice} aria-live="polite">
                  {notice}
                </output>
              ) : null}
              {expiresAt ? (
                <p className={styles.help}>
                  Active link expires at{' '}
                  {new Date(expiresAt).toLocaleString([], {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}{' '}
                  local time.
                </p>
              ) : null}
              {error ? (
                <>
                  <p className={styles.error} role="alert" aria-live="assertive">
                    {error}
                  </p>
                  {error === FREE_INVOICE_LIMIT_MESSAGE ? (
                    <Button asChild type="button" size="sm">
                      <Link href="/signup?plan=monthly">Start 7-day Pro trial</Link>
                    </Button>
                  ) : null}
                </>
              ) : null}
              <Button
                type="button"
                variant="outline"
                onClick={() => void resendLink()}
                disabled={busy}
              >
                <RefreshCw aria-hidden="true" /> Resend confirmation link
              </Button>
              <button
                type="button"
                className={styles.changeEmail}
                onClick={() => {
                  setPhase('email');
                  setToken(null);
                  requestIdentityRef.current = null;
                  setError(null);
                  setNotice(null);
                }}
                disabled={busy}
              >
                Use a different email
              </button>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
