// @polsia:user-owned — responsive no-signup client invoice portal island.
'use client';

import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  FileText,
  LoaderCircle,
  RefreshCw,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { PaymentProviderLogo } from '@/components/custom/payment-provider-logo';
import { PdfDownloadButton } from '@/components/custom/pdf-download-button';
import { Button } from '@/components/ui/button';
import { apiFetch } from '@/lib/api-client';
import { invoiceLifecycleStatusLabel } from '@/lib/business/invoice-status';
import {
  type ClientPortalInvoice,
  type ClientPortalResponse,
  clientPortalResponseSchema,
} from '@/lib/contracts/client-portal';
import {
  paymentSessionResponseSchema,
  paymentVerificationResponseSchema,
} from '@/lib/contracts/invoice-payments';

function money(cents: number, currency: ClientPortalInvoice['currency']): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(cents / 100);
}

function paymentLabelMoney(cents: number, currency: ClientPortalInvoice['currency']): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

function dateLabel(value: string): string {
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(parsed.getTime())
    ? value || 'Date unavailable'
    : new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' }).format(parsed);
}

function statusClass(status: ClientPortalInvoice['status']): string {
  if (status === 'paid') return 'bg-primary/10 text-primary';
  if (status === 'overdue') return 'bg-destructive/10 text-destructive';
  if (status === 'partial' || status === 'payment-reported') {
    return 'bg-amber-500/15 text-amber-800 dark:text-amber-300';
  }
  return 'bg-muted text-muted-foreground';
}

function StatusBadge({ status }: { status: ClientPortalInvoice['status'] }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass(status)}`}
    >
      {invoiceLifecycleStatusLabel[status]}
    </span>
  );
}

function delay(milliseconds: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, milliseconds));
}

export function ClientInvoicePortal({ token }: { token: string }) {
  const [portal, setPortal] = useState<ClientPortalResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    setError(false);
    const result = await apiFetch(`/api/client-portals/${encodeURIComponent(token)}`, {
      schema: clientPortalResponseSchema,
    });
    setPortal(result);
  }, [token]);

  const verifyReturn = useCallback(async () => {
    const params = new URLSearchParams(window.location.search);
    const invoiceToken = params.get('invoice');
    const sessionId = params.get('session_id');
    if (params.get('payment') !== 'success' || !invoiceToken || !sessionId) return;

    for (let attempt = 0; attempt < 5; attempt += 1) {
      try {
        const result = await apiFetch(
          `/api/invoices/${encodeURIComponent(invoiceToken)}/payments/verify`,
          {
            method: 'POST',
            body: JSON.stringify({ sessionId }),
            schema: paymentVerificationResponseSchema,
          },
        );
        if (result.status === 'succeeded') {
          toast.success('Payment verified');
          break;
        }
      } catch {
        if (attempt === 4) toast.error('Payment verification is temporarily unavailable.');
      }
      if (attempt < 4) await delay(1500);
    }
    window.history.replaceState({}, '', window.location.pathname);
  }, []);

  useEffect(() => {
    void (async () => {
      setLoading(true);
      try {
        await verifyReturn();
        await load();
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    })();
  }, [load, verifyReturn]);

  async function payInvoice(invoice: ClientPortalInvoice) {
    if (invoice.currency !== 'USD') {
      toast.error('Online checkout is currently available only for USD invoices.');
      return;
    }
    try {
      const result = await apiFetch(
        `/api/invoices/${encodeURIComponent(invoice.token)}/payments/session`,
        {
          method: 'POST',
          body: JSON.stringify({ mode: 'full', portalToken: token }),
          schema: paymentSessionResponseSchema,
        },
      );
      window.location.assign(result.checkoutUrl);
    } catch (checkoutError) {
      const message =
        checkoutError instanceof Error &&
        checkoutError.cause &&
        typeof checkoutError.cause === 'object'
          ? (checkoutError.cause as { error?: unknown }).error
          : null;
      toast.error(
        typeof message === 'string' ? message : 'Online checkout is unavailable right now.',
      );
    }
  }

  if (loading) {
    return (
      <main
        className="mx-auto grid min-h-[70vh] max-w-6xl place-items-center px-4 py-12"
        aria-busy="true"
      >
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <LoaderCircle
            className="size-5 animate-spin motion-reduce:animate-none"
            aria-hidden="true"
          />
          Loading your invoices…
        </div>
      </main>
    );
  }

  if (error || !portal) {
    return (
      <main className="mx-auto grid min-h-[70vh] max-w-xl place-items-center px-4 py-12">
        <div className="grid gap-4 text-center" role="alert">
          <AlertCircle className="mx-auto size-8 text-destructive" aria-hidden="true" />
          <h1 className="font-display text-3xl tracking-tight">Portal unavailable</h1>
          <p className="text-muted-foreground">This private link is unavailable or has expired.</p>
          <Button type="button" variant="outline" onClick={() => void load()} className="mx-auto">
            <RefreshCw aria-hidden="true" /> Try again
          </Button>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-16">
      <header className="mb-8 max-w-2xl">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
          PaidQuick client portal
        </p>
        <h1 className="mt-3 break-words font-display text-4xl tracking-tight sm:text-5xl">
          Invoices for {portal.clientName}
        </h1>
        <p className="mt-4 text-muted-foreground">
          Review your invoice history, pay an open balance, and keep payment receipts in one place.
        </p>
      </header>

      {portal.invoices.length === 0 ? (
        <section className="rounded-2xl border border-dashed p-8 text-center sm:p-12">
          <FileText className="mx-auto size-8 text-muted-foreground" aria-hidden="true" />
          <h2 className="mt-4 text-xl font-semibold">No sent invoices yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            Sent invoices for this email address will appear here when the sender delivers one.
          </p>
        </section>
      ) : (
        <div className="grid gap-4">
          {portal.invoices.map((invoice) => (
            <InvoicePortalCard
              key={invoice.id}
              invoice={invoice}
              onPay={() => void payInvoice(invoice)}
            />
          ))}
        </div>
      )}
    </main>
  );
}

function InvoicePortalCard({
  invoice,
  onPay,
}: {
  invoice: ClientPortalInvoice;
  onPay: () => void;
}) {
  const canPay = invoice.payments.summary.remainingCents > 0;
  const paymentAmount = Math.min(
    invoice.paymentRequest?.amountCents ?? invoice.payments.summary.remainingCents,
    invoice.payments.summary.remainingCents,
  );
  return (
    <article className="grid gap-5 rounded-2xl border bg-card p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted-foreground">
            Invoice
          </p>
          <h2 className="mt-1 break-words font-display text-2xl tracking-tight">
            {invoice.invoiceNumber}
          </h2>
        </div>
        <StatusBadge status={invoice.status} />
      </div>
      <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
        <div>
          <dt className="text-muted-foreground">Issue date</dt>
          <dd className="mt-1 font-medium">{dateLabel(invoice.issueDate)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Due date</dt>
          <dd className="mt-1 font-medium">{dateLabel(invoice.dueDate)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Total</dt>
          <dd className="mt-1 font-medium">{money(invoice.totalCents, invoice.currency)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Remaining</dt>
          <dd className="mt-1 font-medium">
            {money(invoice.payments.summary.remainingCents, invoice.currency)}
          </dd>
        </div>
        {invoice.paymentRequest ? (
          <div>
            <dt className="text-muted-foreground">
              {invoice.paymentRequest.kind === 'deposit'
                ? 'Deposit requested'
                : 'Partial payment requested'}
            </dt>
            <dd className="mt-1 font-medium">
              {money(invoice.paymentRequest.amountCents, invoice.currency)}
            </dd>
          </div>
        ) : null}
      </dl>
      {invoice.lateFeeCents > 0 ? (
        <p className="text-sm text-muted-foreground">
          Includes a one-time late fee of {money(invoice.lateFeeCents, invoice.currency)}.
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t pt-4 text-sm text-muted-foreground">
        <span>{money(invoice.payments.summary.paidCents, invoice.currency)} paid</span>
        {invoice.payments.summary.reportedCents > 0 ? (
          <span className="text-amber-800 dark:text-amber-300">
            {money(invoice.payments.summary.reportedCents, invoice.currency)} reported · Awaiting
            Verification
          </span>
        ) : null}
        {invoice.payments.summary.pendingCents > 0 ? (
          <span>{money(invoice.payments.summary.pendingCents, invoice.currency)} processing</span>
        ) : null}
        {invoice.receipts.length > 0 ? (
          <span>
            {invoice.receipts.length} receipt{invoice.receipts.length === 1 ? '' : 's'} available
          </span>
        ) : null}
      </div>
      <div className="flex flex-wrap gap-2">
        {canPay && invoice.currency === 'USD' ? (
          <Button type="button" onClick={onPay}>
            Pay open balance
          </Button>
        ) : null}
        <Button asChild type="button" variant="outline">
          <a href={invoice.hostedUrl} target="_blank" rel="noreferrer">
            Open invoice <ExternalLink aria-hidden="true" />
          </a>
        </Button>
        <PdfDownloadButton
          documentSpec={invoice.documentSpec}
          downloadUrl={`/api/invoices/${encodeURIComponent(invoice.token)}/pdf`}
          fileName={invoice.fileName}
          type="button"
          variant="outline"
        >
          Download invoice
        </PdfDownloadButton>
        {invoice.receipts.map((receipt) => (
          <PdfDownloadButton
            key={receipt.id}
            documentSpec={receipt.documentSpec}
            fileName={receipt.fileName}
            type="button"
            variant="ghost"
          >
            Download receipt
          </PdfDownloadButton>
        ))}
      </div>
      {canPay && invoice.currency !== 'USD' ? (
        <p className="text-sm text-muted-foreground">
          Online checkout is available only for USD invoices. Use one of the saved payment methods
          below.
        </p>
      ) : null}
      {canPay && invoice.payments.methods.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No payment destination is configured. Contact the sender for instructions.
        </p>
      ) : canPay ? (
        <div className="grid gap-2 border-t pt-4">
          <h3 className="text-sm font-semibold">Other payment options</h3>
          <div className="grid gap-2 sm:grid-cols-2">
            {invoice.payments.methods.map((method) => (
              <div className="rounded-lg bg-muted/50 p-3 text-sm" key={method.key}>
                <div className="flex min-w-0 items-center gap-2 font-medium">
                  <PaymentProviderLogo methodKey={method.key} label={method.label} />
                  <span className="break-words">{method.label}</span>
                </div>
                <p className="mt-1 break-words text-muted-foreground">{method.value}</p>
                {method.actionUrl ? (
                  <a
                    className="mt-2 inline-flex items-center gap-1 font-medium text-primary underline"
                    href={method.actionUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {method.key === 'cashApp'
                      ? `Pay ${paymentLabelMoney(paymentAmount, invoice.currency)} with Cash App`
                      : 'Open destination'}{' '}
                    <ExternalLink className="size-3" aria-hidden="true" />
                  </a>
                ) : (
                  <div className="mt-2 rounded-md border border-dashed p-2 text-muted-foreground">
                    <strong className="block text-foreground">Payment instructions</strong>
                    <span className="mt-1 block whitespace-pre-wrap">{method.value}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : null}
      {!canPay ? (
        <p className="flex items-center gap-2 text-sm text-primary">
          <CheckCircle2 aria-hidden="true" /> Paid in full
        </p>
      ) : null}
    </article>
  );
}
