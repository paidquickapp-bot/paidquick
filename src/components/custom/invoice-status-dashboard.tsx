// @polsia:user-owned — Pro hosted-invoice lifecycle dashboard island.
'use client';

import { ExternalLink, LoaderCircle, MessageSquareText, RefreshCw, Repeat2 } from 'lucide-react';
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
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { apiFetch } from '@/lib/api-client';
import {
  type InvoiceLifecycleStatus,
  invoiceLifecycleStatusLabel,
  isValidDateOnly,
} from '@/lib/business/invoice-status';
import { buildReminderMessage, buildShareMessage, buildSmsUrl } from '@/lib/business/share-links';
import {
  type HostedInvoiceListItem,
  hostedInvoiceListResponseSchema,
  type MoneyOwedSummary,
} from '@/lib/contracts/hosted-invoice';

function money(cents: number, currency = 'USD'): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(cents / 100);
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
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass(status)}`}
    >
      {invoiceLifecycleStatusLabel[status]}
    </span>
  );
}

function dateLabel(value: string): string {
  if (!isValidDateOnly(value)) return value || 'Due date unavailable';
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(parsed.getTime())
    ? 'Due date unavailable'
    : new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' }).format(parsed);
}

function agingLabel(invoice: HostedInvoiceListItem): string | null {
  if (invoice.remainingCents <= 0 || invoice.overdueDays <= 0) return null;
  return `${invoice.overdueDays} day${invoice.overdueDays === 1 ? '' : 's'} overdue`;
}

/** Prefilled SMS body: balance due + hosted link, in the invoice's language. */
function textReminderMessage(invoice: HostedInvoiceListItem): string {
  return buildReminderMessage({
    language: invoice.language,
    clientName: invoice.clientName,
    businessName: invoice.senderName,
    documentNumber: invoice.invoiceNumber,
    amountDue: money(invoice.remainingCents, invoice.currency),
    link: invoice.hostedUrl,
  });
}

function SummaryCard({ label, value }: { label: string; value: number | null }) {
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

export function InvoiceStatusDashboard() {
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
      <section className="grid gap-3 sm:grid-cols-3" aria-label="Money owed summary">
        <SummaryCard label="Total outstanding" value={summary?.outstandingCents ?? null} />
        <SummaryCard label="Total overdue" value={summary?.overdueCents ?? null} />
        <SummaryCard label="Paid this month" value={summary?.paidThisMonthCents ?? null} />
      </section>
      <Card>
        <CardHeader className="gap-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <CardTitle>Invoices</CardTitle>
              <CardDescription>
                Your outstanding balances are ordered by the oldest overdue invoice first. Track
                delivery, client views, freelancer-recorded payments, payment reports, and confirmed
                settlement here.
              </CardDescription>
            </div>
            <AccountantExportActions />
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="flex items-center gap-2 text-sm text-muted-foreground" aria-live="polite">
              <LoaderCircle
                className="size-4 animate-spin motion-reduce:animate-none"
                aria-hidden="true"
              />
              Loading hosted invoices…
            </p>
          ) : error ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-destructive" role="alert">
                We could not load hosted invoices.
              </p>
              <Button type="button" variant="outline" size="sm" onClick={() => void load()}>
                <RefreshCw aria-hidden="true" /> Try again
              </Button>
            </div>
          ) : items.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No hosted invoices yet. Email an invoice from the Pro workspace to start tracking it.
            </p>
          ) : (
            <>
              <div className="grid gap-3 sm:hidden">
                {items.map((item) => (
                  <InvoiceCard key={item.id} invoice={item} onSaved={load} />
                ))}
              </div>
              <div className="hidden overflow-x-auto sm:block">
                <table className="w-full min-w-[52rem] text-left text-sm">
                  <thead className="border-b text-xs uppercase tracking-wide text-muted-foreground">
                    <tr>
                      <th className="px-2 py-3 font-medium">Invoice</th>
                      <th className="px-2 py-3 font-medium">Status</th>
                      <th className="px-2 py-3 font-medium">Due</th>
                      <th className="px-2 py-3 font-medium">Progress</th>
                      <th className="px-2 py-3 font-medium">Actions</th>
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
                          <p>{dateLabel(item.dueDate)}</p>
                          {agingLabel(item) ? (
                            <p className="mt-1 text-destructive">{agingLabel(item)}</p>
                          ) : null}
                        </td>
                        <td className="px-2 py-4 whitespace-nowrap">
                          <p className="font-medium">
                            {money(item.paidCents, item.currency)} of{' '}
                            {money(item.totalCents, item.currency)}
                          </p>
                          <p className="mt-1 text-muted-foreground">
                            {money(item.remainingCents, item.currency)} remaining
                          </p>
                          {item.paymentRequest ? (
                            <p className="mt-1 text-muted-foreground">
                              {item.paymentRequest.kind === 'deposit'
                                ? 'Deposit'
                                : 'Partial payment'}{' '}
                              requested: {money(item.paymentRequest.amountCents, item.currency)}
                            </p>
                          ) : null}
                          {item.reportedCents > 0 ? (
                            <p className="mt-1 text-amber-700 dark:text-amber-300">
                              {money(item.reportedCents, item.currency)} reported · Awaiting
                              Verification
                            </p>
                          ) : null}
                          {item.lateFeeCents > 0 ? (
                            <p className="mt-1 text-muted-foreground">
                              Includes {money(item.lateFeeCents, item.currency)} late fee
                            </p>
                          ) : null}
                          {item.status === 'paid' ? (
                            <p className="mt-1 max-w-xs break-words text-xs text-muted-foreground">
                              Payment recorded outside PaidQuick. PaidQuick does not process, hold,
                              or verify funds.
                            </p>
                          ) : null}
                        </td>
                        <td className="px-2 py-4">
                          <InvoiceActions invoice={item} onSaved={load} />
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
      <InvoiceEstimatesPanel />
    </div>
  );
}

function InvoiceCard({
  invoice,
  onSaved,
}: {
  invoice: HostedInvoiceListItem;
  onSaved: () => void;
}) {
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
          <dt className="text-muted-foreground">Due</dt>
          <dd className="mt-1 font-medium">{dateLabel(invoice.dueDate)}</dd>
          {agingLabel(invoice) ? (
            <dd className="mt-1 text-destructive">{agingLabel(invoice)}</dd>
          ) : null}
        </div>
        <div>
          <dt className="text-muted-foreground">Remaining</dt>
          <dd className="mt-1 font-medium">{money(invoice.remainingCents, invoice.currency)}</dd>
        </div>
      </dl>
      <p className="text-sm text-muted-foreground">
        {money(invoice.paidCents, invoice.currency)} paid of{' '}
        {money(invoice.totalCents, invoice.currency)}
      </p>
      {invoice.paymentRequest ? (
        <p className="text-sm text-muted-foreground">
          {invoice.paymentRequest.kind === 'deposit' ? 'Deposit' : 'Partial payment'} requested:{' '}
          {money(invoice.paymentRequest.amountCents, invoice.currency)}
        </p>
      ) : null}
      {invoice.reportedCents > 0 ? (
        <p className="text-sm text-amber-800 dark:text-amber-300">
          {money(invoice.reportedCents, invoice.currency)} reported · Awaiting Verification
        </p>
      ) : null}
      {invoice.lateFeeCents > 0 ? (
        <p className="text-sm text-muted-foreground">
          Includes {money(invoice.lateFeeCents, invoice.currency)} late fee
        </p>
      ) : null}
      {invoice.status === 'paid' ? (
        <p className="text-xs text-muted-foreground">
          Payment recorded outside PaidQuick. PaidQuick does not process, hold, or verify funds.
        </p>
      ) : null}
      <InvoiceActions invoice={invoice} onSaved={onSaved} />
    </article>
  );
}

function InvoiceActions({
  invoice,
  onSaved,
}: {
  invoice: HostedInvoiceListItem;
  onSaved: () => void;
}) {
  const unpaid = invoice.remainingCents > 0;
  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <Button asChild type="button" size="sm">
          <Link
            href={`/invoice?duplicate=${encodeURIComponent(invoice.id)}`}
            aria-label={`Repeat invoice ${invoice.invoiceNumber} with today's date`}
            title="Same as last time: a new invoice with today's date, ready to send"
          >
            <Repeat2 aria-hidden="true" />
            Repeat invoice
          </Link>
        </Button>
        {invoice.sentAt && unpaid ? (
          <Button asChild type="button" variant="outline" size="sm">
            <a
              href={buildSmsUrl(textReminderMessage(invoice), invoice.clientPhone)}
              aria-label={`Text a payment reminder for invoice ${invoice.invoiceNumber}`}
            >
              <MessageSquareText aria-hidden="true" />
              Text reminder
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
                Open link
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
                total: money(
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
