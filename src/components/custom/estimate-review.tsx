// @polsia:user-owned — public account-free estimate review and decision island.
'use client';

import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  ExternalLink,
  FileText,
  LoaderCircle,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { JobAttachmentsGallery } from '@/components/custom/job-attachments-gallery';
import { PdfDownloadButton } from '@/components/custom/pdf-download-button';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { apiFetch } from '@/lib/api-client';
import { formatCustomerDisplayDate } from '@/lib/business/document-language';
import { estimatePageCopy } from '@/lib/business/document-view-copy';
import { parseMoneyToCents } from '@/lib/business/invoice';
import {
  type EstimatePublicResponse,
  estimateDecisionResponseSchema,
  estimateDepositReportResponseSchema,
  estimatePublicResponseSchema,
} from '@/lib/contracts/estimate';

function money(cents: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);
}

function dateLabel(value: string | null, language: 'en' | 'es'): string {
  if (value && language === 'es') {
    return formatCustomerDisplayDate(value.slice(0, 10), language);
  }
  return value
    ? new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' }).format(new Date(value))
    : language === 'es'
      ? 'Sin registro'
      : 'Not recorded';
}

function apiErrorMessage(error: unknown, language: 'en' | 'es'): string {
  const cause = error instanceof Error ? error.cause : undefined;
  if (cause && typeof cause === 'object' && 'error' in cause) return String(cause.error);
  return language === 'es'
    ? 'No se pudo guardar su decisión. Inténtelo de nuevo.'
    : 'We could not save your decision. Please try again.';
}

export function EstimateReview({ token }: { token: string }) {
  const [estimate, setEstimate] = useState<EstimatePublicResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<'approve' | 'reject' | null>(null);
  const [reportMethod, setReportMethod] = useState('');
  const [reportAmount, setReportAmount] = useState('');
  const [reportNote, setReportNote] = useState('');
  const [reportBusy, setReportBusy] = useState(false);
  const language = estimate?.language ?? 'en';
  const copy = estimatePageCopy(language);

  useEffect(() => {
    if (!estimate) return;
    document.title = `${language === 'es' ? 'Cotización' : 'Estimate'} ${estimate.estimateNumber} | PaidQuick`;
  }, [estimate, language]);

  const load = useCallback(async () => {
    const result = await apiFetch(`/api/estimate-links/${encodeURIComponent(token)}`, {
      schema: estimatePublicResponseSchema,
    });
    setEstimate({ ...result, trialAttribution: Boolean(result.trialAttribution) });
    setReportMethod((current) => current || result.depositPayment.methods[0]?.key || '');
    setReportAmount(
      (current) => current || (result.depositCents ? result.depositCents / 100 : '').toString(),
    );
    return result;
  }, [token]);

  useEffect(() => {
    void load()
      .catch(() => setError('This estimate is unavailable or the link is incorrect.'))
      .finally(() => setLoading(false));
  }, [load]);

  async function decide(decision: 'accepted' | 'rejected') {
    if (!estimate || estimate.status !== 'sent' || busy) return;
    setBusy(decision === 'accepted' ? 'approve' : 'reject');
    try {
      await apiFetch(
        `/api/estimate-links/${encodeURIComponent(token)}/${decision === 'accepted' ? 'accept' : 'reject'}`,
        {
          method: 'POST',
          schema: estimateDecisionResponseSchema,
        },
      );
      await load();
      toast.success(decision === 'accepted' ? copy.approveSuccess : copy.rejectSuccess);
    } catch (decisionError) {
      toast.error(apiErrorMessage(decisionError, language));
    } finally {
      setBusy(null);
    }
  }

  async function reportDeposit() {
    if (!estimate || !reportMethod || estimate.status !== 'accepted') return;
    const amountCents = parseMoneyToCents(reportAmount);
    if (amountCents === null) {
      toast.error(copy.depositError);
      return;
    }
    setReportBusy(true);
    try {
      await apiFetch(`/api/estimate-links/${encodeURIComponent(token)}/payments/report`, {
        method: 'POST',
        body: JSON.stringify({
          amountCents,
          method: reportMethod,
          note: reportNote || undefined,
        }),
        schema: estimateDepositReportResponseSchema,
      });
      await load();
      setReportNote('');
      toast.success(copy.depositSuccess);
    } catch (reportError) {
      toast.error(apiErrorMessage(reportError, language));
    } finally {
      setReportBusy(false);
    }
  }

  if (loading)
    return (
      <main
        className="flex min-h-dvh items-center justify-center px-4 text-sm text-muted-foreground"
        aria-busy="true"
      >
        <LoaderCircle
          className="mr-2 size-5 animate-spin motion-reduce:animate-none"
          aria-hidden="true"
        />
        {copy.loading}
      </main>
    );
  if (error || !estimate)
    return (
      <main className="flex min-h-dvh items-center justify-center px-4">
        <div className="grid max-w-md gap-3 text-center">
          <AlertCircle className="mx-auto size-8 text-destructive" aria-hidden="true" />
          <h1 className="text-2xl font-semibold">{copy.unavailable}</h1>
          <p className="text-muted-foreground">{error ?? copy.unavailableBody}</p>
        </div>
      </main>
    );

  const lines = estimate.documentSpec.lineItems ?? [];
  const terminal = estimate.status !== 'sent';
  const decisionLabel =
    estimate.status === 'accepted' || estimate.status === 'converted'
      ? copy.approved
      : estimate.status === 'rejected'
        ? copy.rejected
        : copy.cancelled;

  return (
    <main className="min-h-dvh bg-muted/30 px-4 py-8 sm:px-6 sm:py-12">
      <div className="mx-auto grid w-full max-w-3xl gap-6">
        <header className="flex flex-col gap-4 rounded-2xl border bg-card p-6 shadow-sm sm:flex-row sm:items-start sm:justify-between sm:p-8">
          <div>
            <p className="text-sm font-medium text-primary">{copy.kicker}</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight">
              {estimate.estimateNumber}
            </h1>
            <p className="mt-2 text-muted-foreground">
              {copy.context} {estimate.senderName} {copy.for} {estimate.clientName}.
            </p>
          </div>
          <PdfDownloadButton
            documentSpec={estimate.documentSpec}
            downloadUrl={`/api/estimate-links/${encodeURIComponent(token)}/pdf`}
            fileName={`paidquick-${estimate.estimateNumber}.pdf`}
            variant="outline"
            loadingLabel={language === 'es' ? 'Preparando PDF…' : undefined}
            downloadedLabel={language === 'es' ? 'Descargado.' : undefined}
            onError={() =>
              toast.error(
                language === 'es'
                  ? 'No se pudo generar el PDF. Inténtelo de nuevo.'
                  : 'The PDF could not be generated. Please try again.',
              )
            }
          >
            {copy.downloadPdf}
          </PdfDownloadButton>
        </header>

        <article className="overflow-hidden rounded-2xl border bg-card shadow-sm">
          {estimate.trialAttribution ? (
            <p className="border-b px-6 py-3 text-center text-xs text-muted-foreground sm:px-8">
              {copy.sentWith}
            </p>
          ) : null}
          <div className="grid gap-5 border-b p-6 sm:grid-cols-2 sm:p-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                {copy.from}
              </p>
              <p className="mt-1 font-medium">{estimate.senderName}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                {copy.preparedFor}
              </p>
              <p className="mt-1 font-medium">{estimate.clientName}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                {copy.issueDate}
              </p>
              <p className="mt-1 flex items-center gap-2">
                <CalendarDays className="size-4 text-primary" aria-hidden="true" />
                {language === 'es'
                  ? formatCustomerDisplayDate(estimate.issueDate, 'es')
                  : estimate.issueDate}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                {copy.dueDate}
              </p>
              <p className="mt-1 flex items-center gap-2">
                <CalendarDays className="size-4 text-primary" aria-hidden="true" />
                {language === 'es'
                  ? formatCustomerDisplayDate(estimate.dueDate, 'es')
                  : estimate.dueDate}
              </p>
            </div>
          </div>
          <div className="p-6 sm:p-8">
            <div className="mb-4 flex items-center gap-2">
              <FileText className="size-5 text-primary" aria-hidden="true" />
              <h2 className="text-lg font-semibold">{copy.details}</h2>
            </div>
            <div className="divide-y rounded-xl border">
              {lines.map((line) => (
                <div
                  className="flex min-w-0 items-start justify-between gap-4 p-4"
                  key={`${line.description}-${line.quantity}-${line.unitAmountCents}`}
                >
                  <div className="min-w-0">
                    <p className="break-words font-medium">{line.description}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {line.quantity} × {money(line.unitAmountCents)}
                    </p>
                  </div>
                  <p className="shrink-0 font-medium">
                    {money(Math.round(line.quantity * line.unitAmountCents))}
                  </p>
                </div>
              ))}
            </div>
            <div className="mt-5 flex items-center justify-between border-t pt-5 text-lg font-semibold">
              <span>{copy.total}</span>
              <span>{money(estimate.totalCents)}</span>
            </div>
            {estimate.documentSpec.notes ? (
              <div className="mt-6 rounded-xl bg-muted/50 p-4">
                <h3 className="font-medium">{copy.notes}</h3>
                <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">
                  {estimate.documentSpec.notes}
                </p>
              </div>
            ) : null}
            {estimate.attachments && estimate.attachments.length > 0 ? (
              <JobAttachmentsGallery
                attachments={estimate.attachments}
                language={estimate.language}
              />
            ) : null}
          </div>
        </article>

        {estimate.depositCents && estimate.status === 'sent' ? (
          <section
            className="grid gap-3 rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.06] p-6 sm:p-8"
            aria-labelledby="deposit-preview-heading"
          >
            <div>
              <p className="text-sm font-medium text-emerald-700 dark:text-emerald-300">
                {copy.depositBeforeWork}
              </p>
              <h2 id="deposit-preview-heading" className="mt-1 text-xl font-semibold">
                {copy.deposit} {money(estimate.depositCents)}
              </h2>
            </div>
            <p className="text-sm leading-6 text-muted-foreground">
              {copy.paymentDisclosure} {copy.availableOptions}{' '}
              {estimate.depositPayment.methods.length > 0
                ? estimate.depositPayment.methods.map((method) => method.label).join(', ')
                : copy.contactForInstructions}
              .
            </p>
          </section>
        ) : null}

        <section
          className="grid gap-4 rounded-2xl border border-primary/20 bg-primary/[0.06] p-6 sm:p-8"
          aria-labelledby="decision-heading"
        >
          <div className="flex gap-3">
            <ShieldCheck className="mt-0.5 size-6 shrink-0 text-primary" aria-hidden="true" />
            <div>
              <h2 id="decision-heading" className="text-xl font-semibold">
                {copy.review}
              </h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{copy.noAccount}</p>
            </div>
          </div>
          {terminal ? (
            <div className="flex flex-col items-start gap-4 rounded-lg border border-primary/30 bg-card p-4 text-sm sm:flex-row sm:justify-between">
              <div className="flex items-start gap-3">
                {estimate.status === 'rejected' ? (
                  <XCircle className="mt-0.5 size-5 text-destructive" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="mt-0.5 size-5 text-primary" aria-hidden="true" />
                )}
                <div>
                  <p className="font-medium">
                    {copy.thisEstimate} {decisionLabel.toLowerCase()}.
                  </p>
                  <p className="mt-1 text-muted-foreground">
                    {copy.decisionRecorded} {dateLabel(estimate.decisionAt, language)}.
                  </p>
                </div>
              </div>
              {estimate.convertedHostedUrl ? (
                <Button asChild type="button" variant="outline">
                  <Link href={estimate.convertedHostedUrl} target="_blank" rel="noreferrer">
                    {copy.openInvoice}
                  </Link>
                </Button>
              ) : null}
            </div>
          ) : (
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button
                type="button"
                size="lg"
                onClick={() => void decide('accepted')}
                disabled={Boolean(busy)}
              >
                {busy === 'approve' ? (
                  <LoaderCircle className="animate-spin motion-reduce:animate-none" />
                ) : (
                  <CheckCircle2 />
                )}
                {busy === 'approve' ? copy.approving : copy.approve}
              </Button>
              <Button
                type="button"
                size="lg"
                variant="outline"
                onClick={() => void decide('rejected')}
                disabled={Boolean(busy)}
              >
                {busy === 'reject' ? (
                  <LoaderCircle className="animate-spin motion-reduce:animate-none" />
                ) : (
                  <XCircle />
                )}
                {busy === 'reject' ? copy.rejecting : copy.reject}
              </Button>
            </div>
          )}
        </section>

        {estimate.depositCents &&
        (estimate.status === 'accepted' || estimate.status === 'converted') ? (
          <section
            className="grid gap-5 rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.06] p-6 sm:p-8"
            aria-labelledby="deposit-heading"
          >
            <div>
              <p className="text-sm font-medium text-emerald-700 dark:text-emerald-300">
                {copy.directPayment}
              </p>
              <h2 id="deposit-heading" className="mt-1 text-xl font-semibold">
                {copy.deposit} {money(estimate.depositCents)}
              </h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                {copy.paymentDisclosure}
              </p>
            </div>
            {estimate.depositPayment.report ? (
              <div className="rounded-xl border bg-card p-4 text-sm">
                <p className="font-medium">
                  {estimate.depositPayment.report.status === 'confirmed'
                    ? copy.depositConfirmed
                    : estimate.depositPayment.report.status === 'rejected'
                      ? copy.depositRejected
                      : copy.depositReported}
                </p>
                <p className="mt-1 text-muted-foreground">
                  {money(estimate.depositPayment.report.reportedAmountCents)} {copy.via}{' '}
                  {estimate.depositPayment.methods.find(
                    (method) => method.key === estimate.depositPayment.report?.method,
                  )?.label ?? estimate.depositPayment.report.method}
                </p>
              </div>
            ) : estimate.status === 'converted' ? (
              <p className="rounded-xl border bg-card p-4 text-sm text-muted-foreground">
                {copy.convertedWithoutDeposit}
              </p>
            ) : estimate.depositPayment.methods.length === 0 ? (
              <p className="rounded-xl border bg-card p-4 text-sm text-muted-foreground">
                {copy.noDestination}
              </p>
            ) : (
              <>
                <div className="grid gap-3 sm:grid-cols-2">
                  {estimate.depositPayment.methods.map((method) => (
                    <div className="rounded-xl border bg-card p-4" key={method.key}>
                      <h3 className="font-medium">{method.label}</h3>
                      <p className="mt-2 whitespace-pre-wrap break-words text-sm">{method.value}</p>
                      <p className="mt-2 text-xs text-muted-foreground">{method.prefillNote}</p>
                      {method.actionUrl ? (
                        <Button asChild type="button" variant="outline" size="sm" className="mt-3">
                          <a href={method.actionUrl} target="_blank" rel="noopener noreferrer">
                            {language === 'es' ? 'Abrir' : 'Open'} {method.label}
                            <ExternalLink aria-hidden="true" />
                          </a>
                        </Button>
                      ) : null}
                    </div>
                  ))}
                </div>
                <div className="grid gap-4 rounded-xl border bg-card p-4">
                  <div>
                    <h3 className="font-medium">{copy.ivePaidDeposit}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {copy.depositReportInstructions}
                    </p>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label
                      htmlFor="estimate-report-amount"
                      className="grid gap-1 text-sm font-medium"
                    >
                      {copy.amountUsd}
                      <input
                        id="estimate-report-amount"
                        className="h-10 rounded-md border border-input bg-background px-3"
                        inputMode="decimal"
                        value={reportAmount}
                        onChange={(event) => setReportAmount(event.target.value)}
                      />
                    </label>
                    <label
                      htmlFor="estimate-report-method"
                      className="grid gap-1 text-sm font-medium"
                    >
                      {copy.method}
                      <select
                        id="estimate-report-method"
                        className="h-10 rounded-md border border-input bg-background px-3"
                        value={reportMethod}
                        onChange={(event) => setReportMethod(event.target.value)}
                      >
                        {estimate.depositPayment.methods.map((method) => (
                          <option value={method.key} key={method.key}>
                            {method.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <label htmlFor="estimate-report-note" className="grid gap-1 text-sm font-medium">
                    {copy.noteOptional}
                    <Textarea
                      id="estimate-report-note"
                      value={reportNote}
                      onChange={(event) => setReportNote(event.target.value)}
                      placeholder={copy.notePlaceholder}
                      maxLength={500}
                      rows={2}
                    />
                  </label>
                  <Button type="button" onClick={() => void reportDeposit()} disabled={reportBusy}>
                    {reportBusy ? copy.reporting : copy.reportDeposit}
                  </Button>
                </div>
              </>
            )}
          </section>
        ) : null}
      </div>
    </main>
  );
}
