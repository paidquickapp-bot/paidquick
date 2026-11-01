// @polsia:user-owned — public hosted invoice rendering island.
'use client';

import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  ExternalLink,
  FileText,
  LoaderCircle,
} from 'lucide-react';
import Image from 'next/image';
import type { CSSProperties } from 'react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { InvoiceQrCode } from '@/components/custom/invoice-qr-code';
import {
  getPaymentProviderStyle,
  PaymentProviderLogo,
} from '@/components/custom/payment-provider-logo';
import { PdfDownloadButton } from '@/components/custom/pdf-download-button';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { apiFetch } from '@/lib/api-client';
import {
  formatCustomerDisplayDate,
  localizedInvoicePaymentTerms,
  localizedPaymentInstructionText,
  localizedPaymentMethodLabel,
} from '@/lib/business/document-language';
import { invoicePageCopy } from '@/lib/business/document-view-copy';
import { parseMoneyToCents } from '@/lib/business/invoice';
import {
  type HostedInvoicePublicResponse,
  hostedInvoicePublicResponseSchema,
} from '@/lib/contracts/hosted-invoice';
import { paymentReportResponseSchema } from '@/lib/contracts/invoice-payments';
import styles from './hosted-invoice.module.css';

function money(cents: number, currency = 'USD'): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(cents / 100);
}

function paymentLabelMoney(cents: number, currency: string): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

function actionLabel(
  method: HostedInvoicePublicResponse['payments']['methods'][number],
  amountCents: number,
  currency: string,
  language: 'en' | 'es',
): string {
  if (method.key === 'cashApp') {
    return language === 'es'
      ? `Pagar ${paymentLabelMoney(amountCents, currency)} con Cash App`
      : `Pay ${paymentLabelMoney(amountCents, currency)} with Cash App`;
  }
  return language === 'es'
    ? `Pagar con ${localizedPaymentMethodLabel(method.label, language)}`
    : `Pay with ${method.label}`;
}

const jobPhotoCopy = {
  en: { heading: 'Job photos', before: 'Before', after: 'After', open: 'Open photo' },
  es: { heading: 'Fotos del trabajo', before: 'Antes', after: 'Después', open: 'Abrir foto' },
} as const;

function JobPhotos({
  photos,
  language,
}: {
  photos: NonNullable<HostedInvoicePublicResponse['photos']>;
  language: 'en' | 'es';
}) {
  const text = jobPhotoCopy[language];
  return (
    <section className={styles.photos} aria-labelledby="job-photos-heading">
      <h3 id="job-photos-heading">{text.heading}</h3>
      <ul className={styles.photoGrid}>
        {photos.map((photo, index) => {
          const label = photo.label ? text[photo.label] : null;
          return (
            <li key={photo.id}>
              <a href={photo.url} target="_blank" rel="noopener noreferrer">
                {/* biome-ignore lint/performance/noImgElement: remote Spaces URLs are not in next/image remotePatterns. */}
                <img
                  src={photo.url}
                  alt={label ? `${text.heading}: ${label}` : `${text.heading} ${index + 1}`}
                  loading="lazy"
                  decoding="async"
                />
                {label ? <span className={styles.photoLabel}>{label}</span> : null}
                <span className="sr-only">{text.open}</span>
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function HostedInvoice({ token }: { token: string }) {
  const [invoice, setInvoice] = useState<HostedInvoicePublicResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reportMethod, setReportMethod] = useState('');
  const [reportNote, setReportNote] = useState('');
  const [reportAmount, setReportAmount] = useState('');
  const [reportBusy, setReportBusy] = useState(false);
  const copy = invoicePageCopy(invoice?.language ?? 'en');

  useEffect(() => {
    if (!invoice) return;
    document.title = `${copy.invoice} ${invoice.invoiceNumber} | PaidQuick`;
  }, [copy.invoice, invoice]);

  const loadInvoice = useCallback(async () => {
    setError(null);
    const result = await apiFetch(`/api/invoices/${encodeURIComponent(token)}`, {
      schema: hostedInvoicePublicResponseSchema,
    });
    setInvoice({ ...result, trialAttribution: Boolean(result.trialAttribution) });
    setReportMethod((current) => current || result.payments.methods[0]?.key || '');
    setReportAmount(
      (current) =>
        current ||
        (
          Math.min(
            result.paymentRequest?.amountCents ?? result.payments.summary.remainingCents,
            result.payments.summary.remainingCents,
          ) / 100
        ).toFixed(2),
    );
  }, [token]);

  useEffect(() => {
    void (async () => {
      try {
        await loadInvoice();
      } catch {
        setError('This hosted invoice is unavailable or the link is incorrect.');
      } finally {
        setLoading(false);
      }
    })();
  }, [loadInvoice]);

  async function reportPayment() {
    if (!invoice || !reportMethod) return;
    const amountCents = parseMoneyToCents(reportAmount);
    if (amountCents === null) {
      toast.error(
        invoice?.language === 'es'
          ? 'Ingrese un monto de pago válido.'
          : `Enter a valid ${invoice?.currency ?? 'USD'} payment amount.`,
      );
      return;
    }
    setReportBusy(true);
    try {
      const result = await apiFetch(`/api/invoices/${encodeURIComponent(token)}/payments/report`, {
        method: 'POST',
        body: JSON.stringify({
          amountCents,
          method: reportMethod,
          note: reportNote || undefined,
        }),
        schema: paymentReportResponseSchema,
      });
      await loadInvoice();
      setReportNote('');
      toast.success(
        invoice.language === 'es'
          ? 'Pago reportado al profesional'
          : 'Payment reported to the freelancer',
      );
      if (result.report.status === 'reported')
        toast(
          invoice.language === 'es'
            ? 'La factura queda pendiente hasta que el profesional confirme el pago.'
            : 'The invoice stays pending until the freelancer confirms it.',
        );
    } catch {
      toast.error(
        invoice.language === 'es'
          ? 'No se pudo reportar el pago. Inténtelo de nuevo.'
          : 'We could not report this payment. Please try again.',
      );
    } finally {
      setReportBusy(false);
    }
  }

  if (loading)
    return (
      <main className={styles.page} aria-busy="true">
        <div className={styles.state}>
          <LoaderCircle
            className="size-5 animate-spin motion-reduce:animate-none"
            aria-hidden="true"
          />
          <p>{copy.loading}</p>
        </div>
      </main>
    );
  if (error || !invoice)
    return (
      <main className={styles.page}>
        <div className={styles.state} role="alert">
          <AlertCircle className="size-6 text-destructive" aria-hidden="true" />
          <h1>{copy.unavailable}</h1>
          <p>{error ?? copy.hostedUnavailable}</p>
        </div>
      </main>
    );

  const lineItems = invoice.documentSpec.lineItems ?? [];
  const isPaid = invoice.payments.summary.status === 'paid';
  const isReported =
    invoice.status === 'payment-reported' || invoice.payments.report?.status === 'reported';
  const accentColor = invoice.documentSpec.invoiceAccentColor ?? '#1A1A1F';
  const paymentAmount = Math.min(
    invoice.paymentRequest?.amountCents ?? invoice.payments.summary.remainingCents,
    invoice.payments.summary.remainingCents,
  );
  const requestedAmount = invoice.paymentRequest ? paymentAmount : null;
  const requestLabel =
    invoice.paymentRequest?.kind === 'deposit' ? copy.depositRequested : copy.partialRequested;
  return (
    <main className={styles.page}>
      <div className={styles.header}>
        <div>
          <p className={styles.kicker}>{copy.kicker}</p>
          <h1>{invoice.invoiceNumber}</h1>
          <p className={styles.context}>
            {copy.context} {invoice.senderName}.
          </p>
        </div>
        <PdfDownloadButton
          documentSpec={invoice.documentSpec}
          downloadUrl={`/api/invoices/${encodeURIComponent(token)}/pdf`}
          fileName={invoice.fileName}
          size="lg"
          className={styles.download}
          loadingLabel={invoice.language === 'es' ? 'Preparando PDF…' : undefined}
          downloadedLabel={invoice.language === 'es' ? 'Descargado.' : undefined}
          onError={() =>
            setError(
              invoice.language === 'es'
                ? 'No se pudo generar el PDF. Inténtelo de nuevo.'
                : 'The PDF could not be generated. Please try again.',
            )
          }
        >
          {copy.downloadPdf}
        </PdfDownloadButton>
      </div>
      <article
        className={styles.card}
        aria-labelledby="hosted-invoice-heading"
        style={{ '--invoice-accent': accentColor } as CSSProperties}
      >
        <div className={styles.paperHeader}>
          <div className={styles.paperBrand}>
            {invoice.documentSpec.logoDataUrl ? (
              <Image
                src={invoice.documentSpec.logoDataUrl}
                alt={invoice.language === 'es' ? 'Logotipo de la factura' : 'Invoice logo'}
                width={112}
                height={56}
                unoptimized
                className={styles.paperLogo}
              />
            ) : null}
            <div>
              <p className={styles.paperKicker}>{copy.invoice}</p>
              <h2 id="hosted-invoice-heading">{invoice.invoiceNumber}</h2>
            </div>
          </div>
          <FileText className="size-7 text-[var(--invoice-accent)]" aria-hidden="true" />
        </div>
        {invoice.trialAttribution ? (
          <p className="border-b border-border/70 py-3 text-center text-xs text-muted-foreground">
            {copy.sentWith}
          </p>
        ) : null}
        <dl className={styles.meta}>
          <div>
            <dt>{copy.from}</dt>
            <dd>{invoice.senderName}</dd>
          </div>
          <div>
            <dt>{copy.billTo}</dt>
            <dd>{invoice.clientName}</dd>
          </div>
          <div>
            <dt>{copy.issueDate}</dt>
            <dd>
              <CalendarDays aria-hidden="true" />
              {invoice.language === 'es'
                ? formatCustomerDisplayDate(invoice.issueDate, 'es')
                : invoice.issueDate}
            </dd>
          </div>
          <div>
            <dt>{copy.dueDate}</dt>
            <dd>
              <CalendarDays aria-hidden="true" />
              {invoice.language === 'es'
                ? formatCustomerDisplayDate(invoice.dueDate, 'es')
                : invoice.dueDate}
            </dd>
          </div>
          <div>
            <dt>{copy.paymentTerms}</dt>
            <dd>
              {invoice.paymentTermsLabel
                ? localizedInvoicePaymentTerms(invoice.paymentTermsLabel, invoice.language)
                : copy.customTerms}
            </dd>
          </div>
        </dl>
        <div className={styles.lines}>
          <div className={styles.lineHeading}>
            <span>{copy.description}</span>
            <span>{copy.amount}</span>
          </div>
          {lineItems.map((item) => (
            <div className={styles.line} key={`${item.description}-${item.unitAmountCents}`}>
              <div>
                <strong>{item.description}</strong>
                <span>
                  {item.quantity} × {money(item.unitAmountCents, invoice.currency)}
                </span>
              </div>
              <strong>
                {money(Math.round(item.quantity * item.unitAmountCents), invoice.currency)}
              </strong>
            </div>
          ))}
        </div>
        <div className={styles.total}>
          <span>{copy.invoiceTotal}</span>
          <strong>{money(invoice.totalCents, invoice.currency)}</strong>
        </div>
        {invoice.lateFeeCents > 0 ? (
          <p className="text-right text-sm text-muted-foreground">
            {copy.lateFee} {money(invoice.lateFeeCents, invoice.currency)}.
          </p>
        ) : null}
        <div className={styles.statusPanel}>
          <div>
            <span className={styles.statusKicker}>{copy.invoiceStatus}</span>
            <strong>{copy.status[invoice.status]}</strong>
          </div>
          {invoice.estimateDepositPaidCents ? (
            <p>
              {copy.depositAlreadyPaid} {money(invoice.estimateDepositPaidCents, invoice.currency)}
            </p>
          ) : null}
          <p>
            {money(invoice.payments.summary.paidCents, invoice.currency)} {copy.paidToDate} ·{' '}
            {money(invoice.payments.summary.remainingCents, invoice.currency)} {copy.remainingDue}
          </p>
          {invoice.payments.summary.reportedCents > 0 ? (
            <p className="text-sm text-amber-800 dark:text-amber-300">
              {money(invoice.payments.summary.reportedCents, invoice.currency)}{' '}
              {copy.reportedAwaiting}
            </p>
          ) : null}
          {requestedAmount ? (
            <p className="text-sm text-muted-foreground">
              {requestLabel}: {money(requestedAmount, invoice.currency)}
            </p>
          ) : null}
        </div>
        {invoice.documentSpec.notes ? (
          <div className={styles.notes}>
            <h3>{copy.notes}</h3>
            <p>{invoice.documentSpec.notes}</p>
          </div>
        ) : null}
        {invoice.photos && invoice.photos.length > 0 ? (
          <JobPhotos photos={invoice.photos} language={invoice.language} />
        ) : null}
        <section className={styles.paymentSection} aria-labelledby="payment-heading">
          <div className={styles.paymentIntro}>
            <div>
              <h3 id="payment-heading" className="flex items-center gap-2 text-lg font-semibold">
                <ExternalLink className="size-5 text-primary" aria-hidden="true" /> {copy.payNow}
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">{copy.paymentDisclosure}</p>
            </div>
            <InvoiceQrCode qr={invoice.qr} language={invoice.language} className={styles.qrCard} />
          </div>
          {isPaid ? (
            <output className={styles.success}>
              <CheckCircle2 aria-hidden="true" /> {copy.paidInFull}
            </output>
          ) : isReported ? (
            <output className={styles.reported}>{copy.paymentReportedLong}</output>
          ) : (
            <div className={styles.methodGrid}>
              {invoice.payments.methods.length === 0 ? (
                <p className="text-sm text-muted-foreground">{copy.noPaymentDestinations}</p>
              ) : (
                invoice.payments.methods.map((method) => (
                  <div
                    className={styles.methodCard}
                    id={`payment-method-${method.key}`}
                    key={method.key}
                  >
                    <div className={styles.methodDetails}>
                      <div className={styles.methodHeading}>
                        <PaymentProviderLogo
                          methodKey={method.key}
                          label={method.label}
                          className={styles.methodLogo}
                        />
                        <h4>{localizedPaymentMethodLabel(method.label, invoice.language)}</h4>
                      </div>
                      <p>{method.value}</p>
                      <p className={styles.prefill}>
                        {localizedPaymentInstructionText(method.prefillNote, invoice.language)}
                      </p>
                    </div>
                    {method.actionUrl ? (
                      <Button
                        asChild
                        type="button"
                        className={styles.providerButton}
                        style={
                          {
                            '--provider-color': getPaymentProviderStyle(method.key)?.color,
                            '--provider-accent': getPaymentProviderStyle(method.key)?.accentColor,
                            '--provider-background':
                              getPaymentProviderStyle(method.key)?.color === '#003087'
                                ? 'linear-gradient(135deg, #003087 0 78%, #009CDE 78%)'
                                : getPaymentProviderStyle(method.key)?.color,
                          } as CSSProperties
                        }
                      >
                        <a href={method.actionUrl} target="_blank" rel="noopener noreferrer">
                          <PaymentProviderLogo
                            methodKey={method.key}
                            label={method.label}
                            className={styles.methodButtonLogo}
                          />
                          {actionLabel(
                            method,
                            paymentAmount,
                            invoice.currency ?? 'USD',
                            invoice.language,
                          )}
                          <ExternalLink aria-hidden="true" />
                        </a>
                      </Button>
                    ) : (
                      <div className="mt-3 rounded-lg border border-dashed bg-muted/40 p-3 text-sm">
                        <strong className="block">{copy.paymentInstructions}</strong>
                        <span className="mt-1 block whitespace-pre-wrap">{method.value}</span>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}
          {!isPaid && !isReported && invoice.payments.methods.length > 0 ? (
            <div className={styles.reportBox}>
              <div>
                <h4>{copy.ivePaid}</h4>
                <p>{copy.reportInstructions}</p>
              </div>
              <div className={styles.reportFields}>
                <label htmlFor="report-amount" className="grid gap-1 text-sm font-medium">
                  {copy.amountCurrency} ({invoice.currency})
                  <input
                    id="report-amount"
                    className="h-10 rounded-md border border-input bg-background px-3"
                    inputMode="decimal"
                    value={reportAmount}
                    onChange={(event) => setReportAmount(event.target.value)}
                  />
                </label>
                <label htmlFor="report-method" className="grid gap-1 text-sm font-medium">
                  {copy.method}
                  <select
                    id="report-method"
                    className="h-10 rounded-md border border-input bg-background px-3"
                    value={reportMethod}
                    onChange={(event) => setReportMethod(event.target.value)}
                  >
                    {invoice.payments.methods.map((method) => (
                      <option value={method.key} key={method.key}>
                        {localizedPaymentMethodLabel(method.label, invoice.language)}
                      </option>
                    ))}
                  </select>
                </label>
                <label htmlFor="report-note" className="grid gap-1 text-sm font-medium">
                  {copy.noteOptional}
                  <Textarea
                    id="report-note"
                    value={reportNote}
                    onChange={(event) => setReportNote(event.target.value)}
                    placeholder={copy.notePlaceholder}
                    maxLength={500}
                    rows={2}
                  />
                </label>
                <Button
                  type="button"
                  onClick={() => void reportPayment()}
                  disabled={reportBusy || !reportMethod}
                >
                  {reportBusy ? copy.reporting : copy.reportPayment}
                </Button>
              </div>
            </div>
          ) : null}
          {invoice.payments.report?.status === 'confirmed' ? (
            <output className={styles.success}>{copy.paymentConfirmed}</output>
          ) : null}
          {invoice.payments.report?.status === 'rejected' ? (
            <output className={styles.reported}>{copy.paymentRejected}</output>
          ) : null}
        </section>
      </article>
    </main>
  );
}
