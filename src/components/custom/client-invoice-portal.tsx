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
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { PaymentProviderLogo } from '@/components/custom/payment-provider-logo';
import { PdfDownloadButton } from '@/components/custom/pdf-download-button';
import { Button } from '@/components/ui/button';
import { apiFetch } from '@/lib/api-client';
import {
  formatCustomerDisplayDate,
  localizedPaymentMethodLabel,
} from '@/lib/business/document-language';
import { invoicePageCopy, portalPageCopy } from '@/lib/business/document-view-copy';
import {
  type ClientPortalInvoice,
  type ClientPortalResponse,
  clientPortalResponseSchema,
} from '@/lib/contracts/client-portal';
import type { DocumentLanguage } from '@/lib/contracts/document-language';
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

function dateLabel(value: string, language: DocumentLanguage): string {
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(parsed.getTime())
    ? value || portalPageCopy(language).dateUnavailable
    : formatCustomerDisplayDate(value, language);
}

function statusClass(status: ClientPortalInvoice['status']): string {
  if (status === 'paid') return 'bg-primary/10 text-primary';
  if (status === 'overdue') return 'bg-destructive/10 text-destructive';
  if (status === 'partial' || status === 'payment-reported') {
    return 'bg-amber-500/15 text-amber-800 dark:text-amber-300';
  }
  return 'bg-muted text-muted-foreground';
}

function StatusBadge({
  status,
  language,
}: {
  status: ClientPortalInvoice['status'];
  language: DocumentLanguage;
}) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass(status)}`}
    >
      {invoicePageCopy(language).status[status]}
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
  const language: DocumentLanguage = portal?.language ?? 'en';
  const copy = portalPageCopy(language);
  const copyRef = useRef(copy);
  copyRef.current = copy;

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
          toast.success(copyRef.current.paymentVerified);
          break;
        }
      } catch {
        if (attempt === 4) toast.error(copyRef.current.verificationUnavailable);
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
      toast.error(copy.checkoutUsdOnly);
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
      toast.error(typeof message === 'string' ? message : copy.checkoutUnavailable);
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
          {copy.loading}
        </div>
      </main>
    );
  }

  if (error || !portal) {
    return (
      <main className="mx-auto grid min-h-[70vh] max-w-xl place-items-center px-4 py-12">
        <div className="grid gap-4 text-center" role="alert">
          <AlertCircle className="mx-auto size-8 text-destructive" aria-hidden="true" />
          <h1 className="font-display text-3xl tracking-tight">{copy.unavailable}</h1>
          <p className="text-muted-foreground">{copy.unavailableBody}</p>
          <Button type="button" variant="outline" onClick={() => void load()} className="mx-auto">
            <RefreshCw aria-hidden="true" /> {copy.tryAgain}
          </Button>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-16" lang={language}>
      <header className="mb-8 max-w-2xl">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">{copy.kicker}</p>
        <h1 className="mt-3 break-words font-display text-4xl tracking-tight sm:text-5xl">
          {copy.invoicesFor(portal.clientName)}
        </h1>
        <p className="mt-4 text-muted-foreground">{copy.intro}</p>
      </header>

      {portal.invoices.length === 0 ? (
        <section className="rounded-2xl border border-dashed p-8 text-center sm:p-12">
          <FileText className="mx-auto size-8 text-muted-foreground" aria-hidden="true" />
          <h2 className="mt-4 text-xl font-semibold">{copy.emptyTitle}</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">{copy.emptyBody}</p>
        </section>
      ) : (
        <div className="grid gap-4">
          {portal.invoices.map((invoice) => (
            <InvoicePortalCard
              key={invoice.id}
              invoice={invoice}
              language={invoice.language ?? language}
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
  language,
  onPay,
}: {
  invoice: ClientPortalInvoice;
  language: DocumentLanguage;
  onPay: () => void;
}) {
  const copy = portalPageCopy(language);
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
            {copy.invoice}
          </p>
          <h2 className="mt-1 break-words font-display text-2xl tracking-tight">
            {invoice.invoiceNumber}
          </h2>
        </div>
        <StatusBadge status={invoice.status} language={language} />
      </div>
      <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
        <div>
          <dt className="text-muted-foreground">{copy.issueDate}</dt>
          <dd className="mt-1 font-medium">{dateLabel(invoice.issueDate, language)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">{copy.dueDate}</dt>
          <dd className="mt-1 font-medium">{dateLabel(invoice.dueDate, language)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">{copy.total}</dt>
          <dd className="mt-1 font-medium">{money(invoice.totalCents, invoice.currency)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">{copy.remaining}</dt>
          <dd className="mt-1 font-medium">
            {money(invoice.payments.summary.remainingCents, invoice.currency)}
          </dd>
        </div>
        {invoice.paymentRequest ? (
          <div>
            <dt className="text-muted-foreground">
              {invoice.paymentRequest.kind === 'deposit'
                ? copy.depositRequested
                : copy.partialRequested}
            </dt>
            <dd className="mt-1 font-medium">
              {money(invoice.paymentRequest.amountCents, invoice.currency)}
            </dd>
          </div>
        ) : null}
      </dl>
      {invoice.lateFeeCents > 0 ? (
        <p className="text-sm text-muted-foreground">
          {copy.lateFee(money(invoice.lateFeeCents, invoice.currency))}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t pt-4 text-sm text-muted-foreground">
        <span>{copy.paid(money(invoice.payments.summary.paidCents, invoice.currency))}</span>
        {invoice.payments.summary.reportedCents > 0 ? (
          <span className="text-amber-800 dark:text-amber-300">
            {copy.reported(money(invoice.payments.summary.reportedCents, invoice.currency))}
          </span>
        ) : null}
        {invoice.payments.summary.pendingCents > 0 ? (
          <span>
            {copy.processing(money(invoice.payments.summary.pendingCents, invoice.currency))}
          </span>
        ) : null}
        {invoice.receipts.length > 0 ? <span>{copy.receipts(invoice.receipts.length)}</span> : null}
      </div>
      <div className="flex flex-wrap gap-2">
        {canPay && invoice.currency === 'USD' ? (
          <Button type="button" onClick={onPay}>
            {copy.payOpenBalance}
          </Button>
        ) : null}
        <Button asChild type="button" variant="outline">
          <a href={invoice.hostedUrl} target="_blank" rel="noreferrer">
            {copy.openInvoice} <ExternalLink aria-hidden="true" />
          </a>
        </Button>
        <PdfDownloadButton
          documentSpec={invoice.documentSpec}
          downloadUrl={`/api/invoices/${encodeURIComponent(invoice.token)}/pdf`}
          fileName={invoice.fileName}
          type="button"
          variant="outline"
          loadingLabel={copy.preparingPdf}
          downloadedLabel={copy.downloaded}
        >
          {copy.downloadInvoice}
        </PdfDownloadButton>
        {invoice.receipts.map((receipt) => (
          <PdfDownloadButton
            key={receipt.id}
            documentSpec={receipt.documentSpec}
            fileName={receipt.fileName}
            type="button"
            variant="ghost"
            loadingLabel={copy.preparingPdf}
            downloadedLabel={copy.downloaded}
          >
            {copy.downloadReceipt}
          </PdfDownloadButton>
        ))}
      </div>
      {canPay && invoice.currency !== 'USD' ? (
        <p className="text-sm text-muted-foreground">{copy.usdOnly}</p>
      ) : null}
      {canPay && invoice.payments.methods.length === 0 ? (
        <p className="text-sm text-muted-foreground">{copy.noDestination}</p>
      ) : canPay ? (
        <div className="grid gap-2 border-t pt-4">
          <h3 className="text-sm font-semibold">{copy.otherOptions}</h3>
          <div className="grid gap-2 sm:grid-cols-2">
            {invoice.payments.methods.map((method) => (
              <div className="rounded-lg bg-muted/50 p-3 text-sm" key={method.key}>
                <div className="flex min-w-0 items-center gap-2 font-medium">
                  <PaymentProviderLogo methodKey={method.key} label={method.label} />
                  <span className="break-words">
                    {localizedPaymentMethodLabel(method.label, language)}
                  </span>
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
                      ? copy.payCashApp(paymentLabelMoney(paymentAmount, invoice.currency))
                      : copy.openDestination}{' '}
                    <ExternalLink className="size-3" aria-hidden="true" />
                  </a>
                ) : (
                  <div className="mt-2 rounded-md border border-dashed p-2 text-muted-foreground">
                    <strong className="block text-foreground">{copy.paymentInstructions}</strong>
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
          <CheckCircle2 aria-hidden="true" /> {copy.paidInFull}
        </p>
      ) : null}
    </article>
  );
}
