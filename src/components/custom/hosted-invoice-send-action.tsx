// @polsia:user-owned — owner-confirmed delivery action for saved hosted invoices.
'use client';

import { LoaderCircle, Send } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { EmailVerification } from '@/components/custom/email-verification';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { apiFetch } from '@/lib/api-client';
import { useSession } from '@/lib/auth-client';
import {
  type HostedInvoiceSendPreview,
  hostedInvoiceSendPreviewResponseSchema,
  hostedInvoiceSendResponseSchema,
} from '@/lib/contracts/hosted-invoice';
import { TRIAL_EMAIL_VERIFICATION_MESSAGE } from '@/lib/contracts/pro-trial';

function apiErrorMessage(error: unknown): string {
  const cause = error instanceof Error ? error.cause : undefined;
  if (cause && typeof cause === 'object' && 'error' in cause) return String(cause.error);
  return 'We could not send this invoice. Please try again.';
}

export function HostedInvoiceSendAction({
  invoiceId,
  invoiceNumber,
  onSent,
}: {
  invoiceId: string;
  invoiceNumber: string;
  onSent: () => void;
}) {
  const { data: session } = useSession();
  const [open, setOpen] = useState(false);
  const [preview, setPreview] = useState<HostedInvoiceSendPreview | null>(null);
  const [loading, setLoading] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [verificationRequired, setVerificationRequired] = useState(false);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoading(true);
    setPreview(null);
    setConfirmed(false);
    setMessage(null);
    setVerificationRequired(false);
    void apiFetch(`/api/invoices/${encodeURIComponent(invoiceId)}/send`, {
      schema: hostedInvoiceSendPreviewResponseSchema,
    })
      .then((result) => {
        if (active) setPreview(result);
      })
      .catch((error: unknown) => {
        if (active) setMessage(apiErrorMessage(error));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [invoiceId, open]);

  async function sendInvoice() {
    if (!preview || !confirmed || busy) return;
    setBusy(true);
    setMessage(null);
    try {
      await apiFetch(`/api/invoices/${encodeURIComponent(invoiceId)}/send`, {
        method: 'POST',
        body: JSON.stringify({ confirmedRecipient: preview.recipientEmail }),
        schema: hostedInvoiceSendResponseSchema,
      });
      toast.success(`Invoice ${invoiceNumber} sent`);
      setVerificationRequired(false);
      setOpen(false);
      onSent();
    } catch (error) {
      const cause = error instanceof Error ? error.cause : null;
      if (
        cause &&
        typeof cause === 'object' &&
        'code' in cause &&
        cause.code === 'email_unverified'
      ) {
        setVerificationRequired(true);
        setMessage(TRIAL_EMAIL_VERIFICATION_MESSAGE);
      } else {
        setMessage(apiErrorMessage(error));
      }
      setConfirmed(false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button type="button" size="sm" onClick={() => setOpen(true)}>
        <Send aria-hidden="true" />
        Send invoice
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Send invoice {invoiceNumber}</DialogTitle>
            <DialogDescription>
              Review the current recipient. The invoice becomes Sent after the email is delivered.
            </DialogDescription>
          </DialogHeader>
          {loading ? (
            <p className="flex items-center gap-2 text-sm text-muted-foreground" aria-live="polite">
              <LoaderCircle
                className="size-4 animate-spin motion-reduce:animate-none"
                aria-hidden="true"
              />
              Loading recipient…
            </p>
          ) : preview ? (
            <div className="grid gap-4 rounded-lg border p-4">
              <div className="grid gap-1">
                <p className="text-sm text-muted-foreground">Recipient</p>
                <p className="break-all font-medium">{preview.recipientEmail}</p>
                <p className="text-xs text-muted-foreground">
                  {preview.recipientSource === 'saved_client'
                    ? 'Current email on the saved client record'
                    : 'Email saved with this invoice'}
                </p>
              </div>
              <label className="flex items-start gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={confirmed}
                  onChange={(event) => setConfirmed(event.target.checked)}
                  disabled={busy}
                  className="mt-0.5 size-4 accent-primary"
                />
                <span>I confirm this is the right recipient for this invoice.</span>
              </label>
            </div>
          ) : null}
          {verificationRequired ? (
            <section className="grid gap-3 rounded-md border border-amber-500/30 bg-amber-500/5 p-3">
              <p className="text-sm font-medium text-foreground" role="alert">
                {TRIAL_EMAIL_VERIFICATION_MESSAGE}
              </p>
              {session?.user?.email ? (
                <EmailVerification
                  email={session.user.email}
                  callbackURL="/dashboard"
                  showHeading={false}
                  showDescription={false}
                />
              ) : null}
            </section>
          ) : null}
          {message && !verificationRequired ? (
            <p
              className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
              role="alert"
            >
              {message}
            </p>
          ) : null}
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={busy}>
                Cancel
              </Button>
            </DialogClose>
            <Button
              type="button"
              onClick={() => void sendInvoice()}
              disabled={loading || !preview || !confirmed || busy}
            >
              {busy ? (
                <LoaderCircle
                  className="animate-spin motion-reduce:animate-none"
                  aria-hidden="true"
                />
              ) : (
                <Send aria-hidden="true" />
              )}
              {busy ? 'Sending…' : 'Confirm and send'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
