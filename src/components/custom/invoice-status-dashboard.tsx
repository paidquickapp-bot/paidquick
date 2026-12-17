// @polsia:user-owned — hosted-invoice lifecycle dashboard island (Pro, and free accounts since Dec 2026).
'use client';

import {
  Download,
  ExternalLink,
  Link2,
  LoaderCircle,
  MessageSquareText,
  RefreshCw,
  Repeat2,
} from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { AccountantExportActions } from '@/components/custom/accountant-export-actions';
import { HostedInvoiceSendAction } from '@/components/custom/hosted-invoice-send-action';
import { InvoiceEstimatesPanel } from '@/components/custom/invoice-estimates-panel';
import { InvoiceJobPhotosDialog } from '@/components/custom/invoice-job-photos-dialog';
import { InvoiceReminderSettings } from '@/components/custom/invoice-reminder-settings';
import { ManualPaymentDialog } from '@/components/custom/manual-payment-dialog';
import { PaymentReportConfirmation } from '@/components/custom/payment-report-confirmation';
import { ShareLinkActions } from '@/components/custom/share-link-actions';
import { useDashboardCopy, useUiLanguage } from '@/components/custom/ui-language';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { apiFetch } from '@/lib/api-client';
import { type InvoiceLifecycleStatus, isValidDateOnly } from '@/lib/business/invoice-status';
import { buildReminderMessage, buildShareMessage, buildSmsUrl } from '@/lib/business/share-links';
import {
  type HostedInvoiceListItem,
  hostedInvoiceListResponseSchema,
  invoiceShareResponseSchema,
  type MoneyOwedSummary,
} from '@/lib/contracts/hosted-invoice';
import {
  type DashboardCopy,
  formatDashboardDate,
  formatDashboardMoney,
} from '@/lib/i18n/dashboard-copy';
import type { UiLanguage } from '@/lib/i18n/ui-language';

type InvoicesCopy = DashboardCopy['invoices'];
/** 'free' = a signed-in free account (option 1, Dec 2026): no Pro-only actions. */
type DashboardPlan = 'pro' | 'free';

/** The token-scoped PDF of a hosted invoice, derived from its link (/invoice/<token>). */
function hostedPdfUrl(hostedUrl: string): string {
  const url = new URL(hostedUrl);
  const token = url.pathname.split('/').filter(Boolean).pop() ?? '';
  return `${url.origin}/api/invoices/${token}/pdf`;
}

/** Customer-facing money (SMS/share text) keeps the US English format of the document. */
function documentMoney(cents: number, currency = 'USD'): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(cents / 100);
}

function useMoney(): (cents: number, currency?: string) => string {
  const { language } = useUiLanguage();
  return (cents, currency = 'USD') => formatDashboardMoney(cents, currency, language);
}

function statusLabel(status: InvoiceLifecycleStatus, copy: InvoicesCopy): string {
  const labels: Record<InvoiceLifecycleStatus, string> = {
    draft: copy.statusDraft,
    sent: copy.statusSent,
    viewed: copy.statusViewed,
    partial: copy.statusPartial,
    'payment-reported': copy.statusPaymentReported,
    paid: copy.statusPaid,
    overdue: copy.statusOverdue,
  };
  return labels[status];
}

function statusClass(status: InvoiceLifecycleStatus): string {
  if (status === 'paid') return 'bg-primary/10 text-primary';
  if (status === 'overdue') return 'bg-destructive/10 text-destructive';
  if (status === 'partial') return 'bg-amber-500/15 text-amber-800 dark:text-amber-300';
  if (status === 'payment-reported') return 'bg-amber-500/15 text-amber-800 dark:text-amber-300';
  if (status === 'viewed') return 'bg-secondary text-secondary-foreground';
  return 'bg-muted text-muted-foreground';
}

function StatusBadge({ status }: { status: InvoiceLifecycleStatus }) {
  const copy = useDashboardCopy().invoices;
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass(status)}`}
    >
      {statusLabel(status, copy)}
    </span>
  );
}

function dateLabel(value: string, copy: InvoicesCopy, language: UiLanguage): string {
  if (!isValidDateOnly(value)) return value || copy.dueUnavailable;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(parsed.getTime())
    ? copy.dueUnavailable
    : formatDashboardDate(parsed, language, { dateStyle: 'medium', timeZone: 'UTC' });
}

function agingLabel(invoice: HostedInvoiceListItem, copy: InvoicesCopy): string | null {
  if (invoice.remainingCents <= 0 || invoice.overdueDays <= 0) return null;
  return copy.overdueDays(invoice.overdueDays);
}

/** Prefilled SMS body: balance due + hosted link, in the invoice's language. */
function textReminderMessage(invoice: HostedInvoiceListItem): string {
  return buildReminderMessage({
    language: invoice.language,
    clientName: invoice.clientName,
    businessName: invoice.senderName,
    documentNumber: invoice.invoiceNumber,
    amountDue: documentMoney(invoice.remainingCents, invoice.currency),
    link: invoice.hostedUrl,
  });
}

function SummaryCard({ label, value }: { label: string; value: number | null }) {
  const money = useMoney();
  return (
    <Card>
      <CardHeader className="gap-1">
        <CardDescription>{label}</CardDescription>
        <CardTitle className="text-2xl tabular-nums">
          {value === null ? '—' : money(value)}
        </CardTitle>
      </CardHeader>
    </Card>
  );
}

export function InvoiceStatusDashboard({ plan = 'pro' }: { plan?: DashboardPlan } = {}) {
  const { language } = useUiLanguage();
  const dashboardCopy = useDashboardCopy();
  const copy = dashboardCopy.invoices;
  const free = plan === 'free';
  const money = useMoney();
  const [items, setItems] = useState<HostedInvoiceListItem[]>([]);
  const [summary, setSummary] = useState<MoneyOwedSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const response = await apiFetch('/api/invoices', { schema: hostedInvoiceListResponseSchema });
      setItems(response.items);
      setSummary(response.summary);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="grid gap-6">
      <section className="grid gap-3 sm:grid-cols-3" aria-label={copy.summaryLabel}>
        <SummaryCard label={copy.totalOutstanding} value={summary?.outstandingCents ?? null} />
        <SummaryCard label={copy.totalOverdue} value={summary?.overdueCents ?? null} />
        <SummaryCard label={copy.paidThisMonth} value={summary?.paidThisMonthCents ?? null} />
      </section>
      <Card>
        <CardHeader className="gap-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <CardTitle>{copy.title}</CardTitle>
              <CardDescription>{copy.description}</CardDescription>
            </div>
            {free ? null : <AccountantExportActions />}
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="flex items-center gap-2 text-sm text-muted-foreground" aria-live="polite">
              <LoaderCircle
                className="size-4 animate-spin motion-reduce:animate-none"
                aria-hidden="true"
              />
              {copy.loading}
            </p>
          ) : error ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-destructive" role="alert">
                {copy.loadError}
              </p>
              <Button type="button" variant="outline" size="sm" onClick={() => void load()}>
                <RefreshCw aria-hidden="true" /> {dashboardCopy.common.tryAgain}
              </Button>
            </div>
          ) : items.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {free ? dashboardCopy.payments.free.empty : copy.empty}
            </p>
          ) : (
            <>
              <div className="grid gap-3 sm:hidden">
                {items.map((item) => (
                  <InvoiceCard key={item.id} invoice={item} onSaved={load} plan={plan} />
                ))}
              </div>
              <div className="hidden overflow-x-auto sm:block">
                <table className="w-full min-w-[52rem] text-left text-sm">
                  <thead className="border-b text-xs uppercase tracking-wide text-muted-foreground">
                    <tr>
                      <th className="px-2 py-3 font-medium">{copy.columnInvoice}</th>
                      <th className="px-2 py-3 font-medium">{copy.columnStatus}</th>
                      <th className="px-2 py-3 font-medium">{copy.columnDue}</th>
                      <th className="px-2 py-3 font-medium">{copy.columnProgress}</th>
                      <th className="px-2 py-3 font-medium">{copy.columnActions}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item) => (
                      <tr className="border-b align-top last:border-0" key={item.id}>
                        <td className="max-w-[13rem] px-2 py-4">
                          <p className="break-words font-medium">{item.invoiceNumber}</p>
                          <p className="mt-1 break-words text-muted-foreground">
                            {item.clientName}
                          </p>
                        </td>
                        <td className="px-2 py-4">
                          <StatusBadge status={item.status} />
                        </td>
                        <td className="px-2 py-4 whitespace-normal">
                          <p>{dateLabel(item.dueDate, copy, language)}</p>
                          {agingLabel(item, copy) ? (
                            <p className="mt-1 text-destructive">{agingLabel(item, copy)}</p>
                          ) : null}
                        </td>
                        <td className="px-2 py-4 whitespace-nowrap">
                          <p className="font-medium">
                            {copy.paidOf(
                              money(item.paidCents, item.currency),
                              money(item.totalCents, item.currency),
                            )}
                          </p>
                          <p className="mt-1 text-muted-foreground">
                            {copy.remaining(money(item.remainingCents, item.currency))}
                          </p>
                          {item.paymentRequest ? (
                            <p className="mt-1 text-muted-foreground">
                              {(item.paymentRequest.kind === 'deposit'
                                ? copy.depositRequested
                                : copy.partialRequested)(
                                money(item.paymentRequest.amountCents, item.currency),
                              )}
                            </p>
                          ) : null}
                          {item.reportedCents > 0 ? (
                            <p className="mt-1 text-amber-700 dark:text-amber-300">
                              {copy.reportedAwaiting(money(item.reportedCents, item.currency))}
                            </p>
                          ) : null}
                          {item.lateFeeCents > 0 ? (
                            <p className="mt-1 text-muted-foreground">
                              {copy.includesLateFee(money(item.lateFeeCents, item.currency))}
                            </p>
                          ) : null}
                          {item.status === 'paid' ? (
                            <p className="mt-1 max-w-xs break-words text-xs text-muted-foreground">
                              {copy.paidOutside}
                            </p>
                          ) : null}
                        </td>
                        <td className="px-2 py-4">
                          <InvoiceActions invoice={item} onSaved={load} plan={plan} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </CardContent>
      </Card>
      {free ? null : <InvoiceEstimatesPanel />}
    </div>
  );
}

function InvoiceCard({
  invoice,
  onSaved,
  plan,
}: {
  invoice: HostedInvoiceListItem;
  onSaved: () => void;
  plan: DashboardPlan;
}) {
  const { language } = useUiLanguage();
  const copy = useDashboardCopy().invoices;
  const money = useMoney();
  return (
    <article className="grid gap-3 rounded-xl border border-border/70 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="break-words font-medium">{invoice.invoiceNumber}</h3>
          <p className="mt-1 break-words text-sm text-muted-foreground">{invoice.clientName}</p>
        </div>
        <StatusBadge status={invoice.status} />
      </div>
      <dl className="grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-muted-foreground">{copy.columnDue}</dt>
          <dd className="mt-1 font-medium">{dateLabel(invoice.dueDate, copy, language)}</dd>
          {agingLabel(invoice, copy) ? (
            <dd className="mt-1 text-destructive">{agingLabel(invoice, copy)}</dd>
          ) : null}
        </div>
        <div>
          <dt className="text-muted-foreground">{copy.remainingLabel}</dt>
          <dd className="mt-1 font-medium">{money(invoice.remainingCents, invoice.currency)}</dd>
        </div>
      </dl>
      <p className="text-sm text-muted-foreground">
        {copy.paidOfTotal(
          money(invoice.paidCents, invoice.currency),
          money(invoice.totalCents, invoice.currency),
        )}
      </p>
      {invoice.paymentRequest ? (
        <p className="text-sm text-muted-foreground">
          {(invoice.paymentRequest.kind === 'deposit'
            ? copy.depositRequested
            : copy.partialRequested)(money(invoice.paymentRequest.amountCents, invoice.currency))}
        </p>
      ) : null}
      {invoice.reportedCents > 0 ? (
        <p className="text-sm text-amber-800 dark:text-amber-300">
          {copy.reportedAwaiting(money(invoice.reportedCents, invoice.currency))}
        </p>
      ) : null}
      {invoice.lateFeeCents > 0 ? (
        <p className="text-sm text-muted-foreground">
          {copy.includesLateFee(money(invoice.lateFeeCents, invoice.currency))}
        </p>
      ) : null}
      {invoice.status === 'paid' ? (
        <p className="text-xs text-muted-foreground">{copy.paidOutside}</p>
      ) : null}
      <InvoiceActions invoice={invoice} onSaved={onSaved} plan={plan} />
    </article>
  );
}

function InvoiceActions({
  invoice,
  onSaved,
  plan,
}: {
  invoice: HostedInvoiceListItem;
  onSaved: () => void;
  plan: DashboardPlan;
}) {
  const copy = useDashboardCopy().invoices;
  const unpaid = invoice.remainingCents > 0;
  if (plan === 'free') return <FreeInvoiceActions invoice={invoice} onSaved={onSaved} />;
  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <Button asChild type="button" size="sm">
          <Link
            href={`/invoice?duplicate=${encodeURIComponent(invoice.id)}`}
            aria-label={copy.repeatInvoiceAria(invoice.invoiceNumber)}
            title={copy.repeatInvoiceTitle}
          >
            <Repeat2 aria-hidden="true" />
            {copy.repeatInvoice}
          </Link>
        </Button>
        {invoice.sentAt && unpaid ? (
          <Button asChild type="button" variant="outline" size="sm">
            <a
              href={buildSmsUrl(textReminderMessage(invoice), invoice.clientPhone)}
              aria-label={copy.textReminderAria(invoice.invoiceNumber)}
            >
              <MessageSquareText aria-hidden="true" />
              {copy.textReminder}
            </a>
          </Button>
        ) : null}
        <InvoiceJobPhotosDialog
          invoiceId={invoice.id}
          invoiceNumber={invoice.invoiceNumber}
          photoCount={invoice.photoCount ?? 0}
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {invoice.sentAt ? (
          <>
            <Button asChild type="button" variant="outline" size="sm">
              <a href={invoice.hostedUrl} target="_blank" rel="noreferrer">
                {copy.openLink}
                <ExternalLink aria-hidden="true" />
              </a>
            </Button>
            <ShareLinkActions
              url={invoice.hostedUrl}
              phone={invoice.clientPhone}
              message={buildShareMessage({
                kind: 'invoice',
                language: invoice.language,
                clientName: invoice.clientName,
                documentNumber: invoice.invoiceNumber,
                total: documentMoney(
                  invoice.remainingCents > 0 ? invoice.remainingCents : invoice.totalCents,
                  invoice.currency,
                ),
                link: invoice.hostedUrl,
              })}
            />
          </>
        ) : (
          <HostedInvoiceSendAction
            invoiceId={invoice.id}
            invoiceNumber={invoice.invoiceNumber}
            onSent={onSaved}
          />
        )}
        {unpaid ? (
          <>
            <ManualPaymentDialog invoice={invoice} mode="full" onSaved={onSaved} />
            <ManualPaymentDialog invoice={invoice} mode="partial" onSaved={onSaved} />
          </>
        ) : null}
        <InvoiceReminderSettings invoice={invoice} />
        {invoice.report?.status === 'reported' ? (
          <PaymentReportConfirmation
            invoiceId={invoice.id}
            reportId={invoice.report.id}
            onReviewed={onSaved}
          />
        ) : null}
      </div>
    </div>
  );
}

/**
 * Free account actions: repeat, re-download the PDF, share a plain read-only link from the
 * owner's own phone, and Mark paid (full amount). Pay buttons, emails, partial payments,
 * photos and reminders stay Pro.
 */
function FreeInvoiceActions({
  invoice,
  onSaved,
}: {
  invoice: HostedInvoiceListItem;
  onSaved: () => void;
}) {
  const copy = useDashboardCopy().invoices;
  const freeCopy = useDashboardCopy().payments.free;
  const unpaid = invoice.remainingCents > 0;
  const [linkBusy, setLinkBusy] = useState(false);
  const [linkError, setLinkError] = useState(false);

  async function turnOnLink() {
    setLinkBusy(true);
    setLinkError(false);
    try {
      await apiFetch(`/api/invoices/${encodeURIComponent(invoice.id)}/share`, {
        method: 'POST',
        schema: invoiceShareResponseSchema,
      });
      onSaved();
    } catch {
      setLinkError(true);
    } finally {
      setLinkBusy(false);
    }
  }

  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <Button asChild type="button" size="sm">
          <Link
            href={`/invoice?duplicate=${encodeURIComponent(invoice.id)}`}
            aria-label={copy.repeatInvoiceAria(invoice.invoiceNumber)}
            title={copy.repeatInvoiceTitle}
          >
            <Repeat2 aria-hidden="true" />
            {copy.repeatInvoice}
          </Link>
        </Button>
        <Button asChild type="button" variant="outline" size="sm">
          <a href={hostedPdfUrl(invoice.hostedUrl)} target="_blank" rel="noreferrer">
            <Download aria-hidden="true" />
            {freeCopy.downloadPdf}
          </a>
        </Button>
        {unpaid ? <ManualPaymentDialog invoice={invoice} mode="full" onSaved={onSaved} /> : null}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {invoice.sentAt ? (
          <>
            <Button asChild type="button" variant="outline" size="sm">
              <a href={invoice.hostedUrl} target="_blank" rel="noreferrer">
                {copy.openLink}
                <ExternalLink aria-hidden="true" />
              </a>
            </Button>
            <ShareLinkActions
              url={invoice.hostedUrl}
              phone={invoice.clientPhone}
              message={buildShareMessage({
                kind: 'invoice',
                language: invoice.language,
                clientName: invoice.clientName,
                documentNumber: invoice.invoiceNumber,
                total: documentMoney(
                  invoice.remainingCents > 0 ? invoice.remainingCents : invoice.totalCents,
                  invoice.currency,
                ),
                link: invoice.hostedUrl,
              })}
            />
            {unpaid ? (
              <Button asChild type="button" variant="outline" size="sm">
                <a
                  href={buildSmsUrl(textReminderMessage(invoice), invoice.clientPhone)}
                  aria-label={copy.textReminderAria(invoice.invoiceNumber)}
                >
                  <MessageSquareText aria-hidden="true" />
                  {copy.textReminder}
                </a>
              </Button>
            ) : null}
          </>
        ) : (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void turnOnLink()}
            disabled={linkBusy}
          >
            <Link2 aria-hidden="true" />
            {freeCopy.shareLink}
          </Button>
        )}
      </div>
      {linkError ? (
        <p className="text-sm text-destructive" role="alert">
          {freeCopy.linkError}
        </p>
      ) : null}
    </div>
  );
}
