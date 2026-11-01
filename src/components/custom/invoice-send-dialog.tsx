// @polsia:user-owned — Pro-only invoice delivery island.
'use client';

import { CheckCircle2, Copy, ExternalLink, LoaderCircle, Mail, Send } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { EmailVerification } from '@/components/custom/email-verification';
import { ShareLinkActions } from '@/components/custom/share-link-actions';
import { useUiCopy } from '@/components/custom/ui-language';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { apiFetch } from '@/lib/api-client';
import { useSession } from '@/lib/auth-client';
import {
  calculateInvoiceTotals,
  formatInvoiceMoney,
  type InvoiceDraft,
  type InvoiceEditorOptions,
  type InvoiceTemplate,
} from '@/lib/business/invoice';
import { buildShareMessage } from '@/lib/business/share-links';
import { trackTikTokEvent } from '@/lib/business/tiktok-pixel';
import type { DocumentLanguage } from '@/lib/contracts/document-language';
import {
  hostedInvoiceCreateRequestSchema,
  hostedInvoiceCreateResponseSchema,
  hostedInvoiceSendRequestSchema,
  hostedInvoiceSendResponseSchema,
  invoiceDraftSchema,
  invoiceTemplateSchema,
  type PaymentRequest,
} from '@/lib/contracts/hosted-invoice';
import { TRIAL_EMAIL_VERIFICATION_MESSAGE } from '@/lib/contracts/pro-trial';

interface InvoiceSendDialogProps {
  draft: InvoiceDraft;
  template: InvoiceTemplate;
  options: InvoiceEditorOptions;
  paymentTermsDays: number;
  paymentRequest: PaymentRequest | null;
  savedClientId: string | null;
  language: DocumentLanguage;
  onRecipientChange: () => void;
  onValidate: () => boolean;
  onInvoiceNumberAssigned: (invoiceNumber: string) => void;
  /** Pro: editor draft whose job photos/attachments move onto the new invoice. */
  attachmentDraftId?: string | null;
  onInvoiceCreated?: (invoiceId: string) => void;
}

type DeliveryState = 'idle' | 'working' | 'sent' | 'error';

function looksLikeEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

function statusFromError(error: unknown): number | null {
  if (!(error instanceof Error)) return null;
  const match = /failed \((\d{3})\)/.exec(error.message);
  return match ? Number(match[1]) : null;
}

function errorMessage(error: unknown): string | null {
  if (!(error instanceof Error) || !error.cause || typeof error.cause !== 'object') return null;
  const cause = error.cause as { error?: unknown; errors?: unknown };
  if (typeof cause.error === 'string') return cause.error;
  if (cause.errors && typeof cause.errors === 'object') {
    const values = Object.values(cause.errors as Record<string, unknown>);
    const first = values.find((value): value is string => typeof value === 'string');
    return first ?? null;
  }
  return null;
}

export function InvoiceSendDialog({
  draft,
  template,
  options,
  paymentTermsDays,
  paymentRequest,
  savedClientId,
  language,
  onRecipientChange,
  onValidate,
  onInvoiceNumberAssigned,
  attachmentDraftId = null,
  onInvoiceCreated,
}: InvoiceSendDialogProps) {
  const { data: session } = useSession();
  const shareCopy = useUiCopy().share;
  const [open, setOpen] = useState(false);
  const [clientEmail, setClientEmail] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [state, setState] = useState<DeliveryState>('idle');
  const [message, setMessage] = useState<string | null>(null);
  const [verificationRequired, setVerificationRequired] = useState(false);
  const [createdInvoice, setCreatedInvoice] = useState<ReturnType<
    typeof hostedInvoiceCreateResponseSchema.parse
  > | null>(null);
  const [sentInvoice, setSentInvoice] = useState<ReturnType<
    typeof hostedInvoiceSendResponseSchema.parse
  > | null>(null);
  const [portalCopied, setPortalCopied] = useState(false);

  useEffect(() => {
    if (open && !clientEmail && looksLikeEmail(draft.clientContact)) {
      setClientEmail(draft.clientContact.trim());
    }
  }, [clientEmail, draft.clientContact, open]);

  function reset() {
    setClientEmail('');
    setEmailError(null);
    setState('idle');
    setMessage(null);
    setVerificationRequired(false);
    setCreatedInvoice(null);
    setSentInvoice(null);
    setPortalCopied(false);
  }

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (!nextOpen) reset();
  }

  async function sendInvoice() {
    if (!onValidate()) {
      setMessage('Check the invoice details before sending.');
      return;
    }

    const parsedEmail = hostedInvoiceCreateRequestSchema.shape.clientEmail.safeParse(clientEmail);
    if (!parsedEmail.success) {
      setEmailError('Enter a valid client email.');
      return;
    }

    setEmailError(null);
    setMessage(null);
    setState('working');

    try {
      let invoice = createdInvoice;
      if (!invoice) {
        const parsedDraft = invoiceDraftSchema.parse(draft);
        const parsedTemplate = invoiceTemplateSchema.parse(template);
        invoice = await apiFetch('/api/invoices', {
          method: 'POST',
          body: JSON.stringify({
            draft: parsedDraft,
            template: parsedTemplate,
            clientEmail: parsedEmail.data,
            savedClientId,
            language,
            options,
            paymentTermsDays,
            paymentRequest,
            useAutomaticNumber: true,
            attachmentDraftId,
          }),
          schema: hostedInvoiceCreateResponseSchema,
        });
        setCreatedInvoice(invoice);
        onInvoiceNumberAssigned(invoice.invoiceNumber);
        onInvoiceCreated?.(invoice.id);
        if (invoice.clientEmail !== parsedEmail.data) {
          setClientEmail(invoice.clientEmail);
          setState('error');
          setMessage('The saved client email changed. Review the updated recipient, then retry.');
          return;
        }
      }

      const sent = await apiFetch(`/api/invoices/${invoice.id}/send`, {
        method: 'POST',
        body: JSON.stringify(
          hostedInvoiceSendRequestSchema.parse({
            confirmedRecipient: invoice.clientEmail,
          }),
        ),
        schema: hostedInvoiceSendResponseSchema,
      });
      setSentInvoice(sent);
      setState('sent');
      setVerificationRequired(false);
      trackTikTokEvent(
        'InvoiceEmailSent',
        { content_name: 'hosted_invoice' },
        `invoice:${sent.id}`,
      );
    } catch (error) {
      setState('error');
      const status = statusFromError(error);
      const cause = error instanceof Error ? error.cause : null;
      if (
        cause &&
        typeof cause === 'object' &&
        'code' in cause &&
        cause.code === 'email_unverified'
      ) {
        setVerificationRequired(true);
        setMessage(TRIAL_EMAIL_VERIFICATION_MESSAGE);
        return;
      }
      if (cause && typeof cause === 'object' && 'recipient' in cause) {
        const recipient = cause.recipient;
        if (typeof recipient === 'string') {
          setClientEmail(recipient);
          setCreatedInvoice((current) =>
            current ? { ...current, clientEmail: recipient } : current,
          );
          setMessage('The saved client email changed. Review the updated recipient, then retry.');
          return;
        }
      }
      if (status === 401) {
        setMessage('Sign in to a PaidQuick account before sending an invoice.');
      } else if (status === 403) {
        setMessage('Active PaidQuick Pro access is required to send invoices.');
      } else if (status === 422) {
        setMessage(
          errorMessage(error) ?? 'Replace unresolved payment placeholders before sending.',
        );
      } else if (status === 502 || createdInvoice) {
        setMessage('The email could not be delivered. Your hosted invoice is saved; retry below.');
      } else {
        setMessage(errorMessage(error) ?? 'We could not send this invoice. Please try again.');
      }
    }
  }

  const isWorking = state === 'working';
  const retrying = Boolean(createdInvoice) && !sentInvoice;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="lg">
          <Mail aria-hidden="true" />
          Email invoice
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100vh-2rem)] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{state === 'sent' ? 'Invoice sent' : 'Email this invoice'}</DialogTitle>
          <DialogDescription>
            {state === 'sent'
              ? 'Your client can view the hosted invoice and download its PDF.'
              : 'PaidQuick Pro sends a professional email with a private hosted invoice link and PDF download.'}
          </DialogDescription>
        </DialogHeader>

        {state === 'sent' && sentInvoice ? (
          <div className="grid gap-4 py-2">
            <div className="flex gap-3 rounded-lg border border-primary/25 bg-primary/5 p-4 text-sm">
              <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
              <p>
                Sent to <strong>{sentInvoice.clientEmail}</strong>.
              </p>
            </div>
            <Button asChild variant="outline" className="w-full">
              <a href={sentInvoice.hostedUrl} target="_blank" rel="noreferrer">
                Open hosted invoice
                <ExternalLink aria-hidden="true" />
              </a>
            </Button>
            <div className="grid gap-2 rounded-lg border p-3">
              <p className="text-sm font-medium">{shareCopy.alsoSend}</p>
              <ShareLinkActions
                url={sentInvoice.hostedUrl}
                phone={draft.clientContact}
                message={buildShareMessage({
                  kind: 'invoice',
                  language,
                  clientName: draft.clientName,
                  documentNumber: draft.invoiceNumber,
                  businessName: draft.businessName,
                  total: formatInvoiceMoney(
                    calculateInvoiceTotals(draft, options).totalCents,
                    options.currency,
                  ),
                  link: sentInvoice.hostedUrl,
                })}
              />
            </div>
            {sentInvoice.portalUrl ? (
              <div className="grid gap-2 rounded-lg border bg-muted/40 p-3">
                <p className="text-sm font-medium">Client invoice portal</p>
                <p className="break-all text-xs text-muted-foreground">{sentInvoice.portalUrl}</p>
                <div className="flex flex-wrap gap-2">
                  <Button asChild type="button" size="sm">
                    <a href={sentInvoice.portalUrl} target="_blank" rel="noreferrer">
                      Open portal
                      <ExternalLink aria-hidden="true" />
                    </a>
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      if (!sentInvoice.portalUrl) return;
                      void navigator.clipboard.writeText(sentInvoice.portalUrl).then(() => {
                        setPortalCopied(true);
                      });
                    }}
                  >
                    <Copy aria-hidden="true" /> {portalCopied ? 'Copied' : 'Copy link'}
                  </Button>
                </div>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="grid gap-4 py-2">
            <div className="grid gap-2">
              <label htmlFor="invoice-recipient-email" className="text-sm font-medium">
                Client email
              </label>
              <Input
                id="invoice-recipient-email"
                type="email"
                value={clientEmail}
                onChange={(event) => {
                  setClientEmail(event.target.value);
                  onRecipientChange();
                  setEmailError(null);
                }}
                placeholder="client@example.com"
                autoComplete="email"
                aria-invalid={Boolean(emailError)}
                aria-describedby={emailError ? 'invoice-recipient-email-error' : undefined}
                disabled={isWorking || Boolean(createdInvoice)}
              />
              {emailError ? (
                <p
                  id="invoice-recipient-email-error"
                  className="text-sm text-destructive"
                  role="alert"
                >
                  {emailError}
                </p>
              ) : null}
              <p className="text-sm text-muted-foreground" aria-live="polite">
                Recipient before sending:{' '}
                <strong className="break-all text-foreground">
                  {createdInvoice?.clientEmail || clientEmail || 'Enter a client email'}
                </strong>
              </p>
            </div>
            {verificationRequired ? (
              <section className="grid gap-3 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3">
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
              <div
                className="grid gap-2 rounded-lg border border-destructive/25 bg-destructive/5 p-3 text-sm text-destructive"
                role="alert"
              >
                <p>{message}</p>
                {message.includes('Sign in') ? (
                  <Button asChild variant="outline" size="sm" className="w-fit">
                    <Link href="/login?callbackURL=%2Finvoice">Sign in</Link>
                  </Button>
                ) : null}
                {message.includes('Pro access') ? (
                  <Button asChild variant="outline" size="sm" className="w-fit">
                    <Link href="/pro">See PaidQuick Pro</Link>
                  </Button>
                ) : null}
              </div>
            ) : null}
          </div>
        )}

        {state !== 'sent' ? (
          <DialogFooter className="gap-2 sm:flex-row">
            <DialogClose asChild>
              <Button type="button" variant="ghost" disabled={isWorking}>
                Cancel
              </Button>
            </DialogClose>
            <Button type="button" onClick={() => void sendInvoice()} disabled={isWorking}>
              {isWorking ? (
                <LoaderCircle
                  className="animate-spin motion-reduce:animate-none"
                  aria-hidden="true"
                />
              ) : (
                <Send aria-hidden="true" />
              )}
              {isWorking
                ? retrying
                  ? 'Retrying email…'
                  : 'Preparing invoice…'
                : retrying
                  ? 'Retry email'
                  : 'Send invoice'}
            </Button>
          </DialogFooter>
        ) : (
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button">Done</Button>
            </DialogClose>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
