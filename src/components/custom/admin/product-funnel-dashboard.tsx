// @polsia:user-owned — private daily event and lifecycle conversion reporting island.

'use client';

import { BarChart3, LoaderCircle, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ProductPagesPanel } from '@/components/custom/admin/product-pages-panel';
import { ReportDateFilter } from '@/components/custom/admin/report-date-filter';
import { SourceFunnelPanel } from '@/components/custom/admin/source-funnel-panel';
import { type DataColumn, DataTable } from '@/components/custom/app-ui/data-table';
import { EmptyState } from '@/components/custom/app-ui/empty-state';
import { MetricCard, MetricGrid } from '@/components/custom/app-ui/metrics';
import { PageHeader } from '@/components/custom/app-ui/page-header';
import { Panel } from '@/components/custom/app-ui/panel';
import { Button } from '@/components/ui/button';
import { apiFetch } from '@/lib/api-client';
import {
  type ProductEventDaily,
  type ProductEventReport,
  productEventReportSchema,
} from '@/lib/contracts/product-events';

const requestedEventNames = [
  'page_view',
  'invoice_started',
  'preview',
  'pdf_downloaded',
  'email_entered',
  'email_verified',
  'pdf_delivered',
  'signup',
  'trial_started',
  'pro',
  'download_blocked',
  'pdf_generated',
] as const;

const BLOCKED_REASON_LABELS: Record<string, string> = {
  client: 'client name',
  description: 'what was done (item description)',
  quantity: 'quantity',
  price: 'price',
  example_price: 'example price not confirmed',
  details: 'other details (number, dates, tax)',
  unknown: 'reason not recorded',
};

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC', // the YYYY-MM-DD key is already an Eastern-time day; just print it
  }).format(new Date(`${value}T00:00:00.000Z`));
}

export function ProductFunnelDashboard() {
  const [report, setReport] = useState<ProductEventReport | null>(null);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [appliedRange, setAppliedRange] = useState({ start: '', end: '' });
  const [rangeError, setRangeError] = useState<string | null>(null);
  const [error, setError] = useState<'unauthorized' | 'forbidden' | 'failed' | null>(null);
  const [loading, setLoading] = useState(true);

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError(null);
    setReport(null);
    try {
      const params = new URLSearchParams();
      if (appliedRange.start && appliedRange.end) {
        params.set('start', appliedRange.start);
        params.set('end', appliedRange.end);
      }
      const next = await apiFetch(
        `/api/admin/analytics${params.size ? `?${params.toString()}` : ''}`,
        { schema: productEventReportSchema },
      );
      setReport(next);
    } catch (cause) {
      const message =
        cause instanceof Error && cause.cause && typeof cause.cause === 'object'
          ? String((cause.cause as { error?: unknown }).error ?? '')
          : '';
      setError(
        message.toLowerCase().includes('unauthorized')
          ? 'unauthorized'
          : message.toLowerCase().includes('forbidden')
            ? 'forbidden'
            : 'failed',
      );
    } finally {
      setLoading(false);
    }
  }, [appliedRange.end, appliedRange.start]);

  useEffect(() => {
    void loadReport();
  }, [loadReport]);

  function applyRange() {
    if (!startDate && !endDate) {
      setRangeError(null);
      setAppliedRange({ start: '', end: '' });
      return;
    }
    if (!startDate || !endDate) {
      setRangeError('Choose both a start and end date (Eastern time).');
      setReport(null);
      return;
    }
    if (startDate > endDate) {
      setRangeError('The end date must be on or after the start date.');
      setReport(null);
      return;
    }
    setRangeError(null);
    setAppliedRange({ start: startDate, end: endDate });
  }

  function clearRange() {
    setStartDate('');
    setEndDate('');
    setRangeError(null);
    setAppliedRange({ start: '', end: '' });
  }

  const columns = useMemo<readonly DataColumn<ProductEventDaily>[]>(
    () => [
      {
        id: 'date',
        header: 'Date (ET)',
        cell: (row) => <time dateTime={row.date}>{formatDate(row.date)}</time>,
      },
      {
        id: 'visitor_session_started',
        header: 'visitor_session_started',
        cell: (row) => row.counts.visitor_session_started,
        align: 'right',
      },
      ...requestedEventNames.map((eventName) => ({
        id: eventName,
        header: eventName,
        cell: (row: ProductEventDaily) => row.counts[eventName],
        align: 'right' as const,
      })),
    ],
    [],
  );

  const totalEvents = report?.daily.reduce(
    (total, day) => total + Object.values(day.counts).reduce((sum, count) => sum + count, 0),
    0,
  );
  const pageViewRows = report?.daily.reduce((total, day) => total + day.counts.page_view, 0) ?? 0;
  const distinctVisitors = report?.funnel.find((step) => step.stage === 'visit')?.count ?? 0;
  const noEvents = report !== null && totalEvents === 0;

  return (
    <div className="app-ui" data-density="compact">
      <PageHeader
        title="PaidQuick product analytics"
        description="Private first-party telemetry. Choose an inclusive date range (Eastern time); QA/test email exclusions and bot traffic are removed."
        actions={
          <Button
            type="button"
            variant="outline"
            onClick={() => void loadReport()}
            disabled={loading}
          >
            <RefreshCw
              aria-hidden="true"
              className={loading ? 'animate-spin motion-reduce:animate-none' : undefined}
            />
            Refresh
          </Button>
        }
      />

      <ReportDateFilter
        start={startDate}
        end={endDate}
        onStartChange={setStartDate}
        onEndChange={setEndDate}
        onApply={applyRange}
        onClear={clearRange}
        busy={loading}
      />
      {rangeError ? (
        <p className="text-sm text-destructive" role="alert">
          {rangeError}
        </p>
      ) : null}

      {loading && !report ? (
        <div className="flex min-h-48 items-center justify-center rounded-xl border border-border bg-card">
          <p className="flex items-center gap-2 text-sm text-muted-foreground" aria-live="polite">
            <LoaderCircle
              className="size-4 animate-spin motion-reduce:animate-none"
              aria-hidden="true"
            />
            Loading event analytics…
          </p>
        </div>
      ) : error ? (
        <Panel
          title={
            error === 'forbidden'
              ? 'Admin access required'
              : error === 'unauthorized'
                ? 'Sign in required'
                : 'Analytics unavailable'
          }
          description="The private report did not return usable counts."
        >
          <div className="flex flex-col items-start gap-4">
            <p className="text-sm text-muted-foreground" role="alert">
              {error === 'forbidden'
                ? 'Your account is signed in but does not have permission to view this report.'
                : error === 'unauthorized'
                  ? 'Sign in with an authorized admin account to view this report.'
                  : 'Try the report again. Public tools continue to work if telemetry is unavailable.'}
            </p>
            {error === 'failed' ? (
              <Button type="button" variant="outline" onClick={() => void loadReport()}>
                <RefreshCw aria-hidden="true" />
                Try again
              </Button>
            ) : null}
          </div>
        </Panel>
      ) : report ? (
        <>
          <MetricGrid label="Visit identities and page view events">
            <MetricCard
              label="Distinct visitors"
              value={distinctVisitors.toLocaleString('en-US')}
              detail="Unique visitor IDs, with account IDs as fallback, that started a session or viewed a page in this range."
            />
            <MetricCard
              label="page_view event rows"
              value={pageViewRows.toLocaleString('en-US')}
              detail="Sum of daily page_view rows after the same date, QA, bot, and email-exclusion filters."
            />
          </MetricGrid>
          {report.mainFunnel ? (
            <Panel
              title="Main funnel"
              description={`Distinct people per step, ET ${report.range.from} through ${report.range.to}. QA/test, owner, Report-excluded (spam) accounts and bots are left out. Each % is of the step before.`}
            >
              <ol className="grid gap-2 sm:grid-cols-3 lg:grid-cols-6" aria-label="Main funnel">
                {report.mainFunnel.map((step, index) => {
                  const previous = index > 0 ? report.mainFunnel?.[index - 1]?.count : undefined;
                  const rate =
                    previous && previous > 0
                      ? `${Math.round((step.count / previous) * 100)}%`
                      : null;
                  return (
                    <li
                      key={step.stage}
                      className="rounded-xl border border-border bg-card px-3 py-2"
                    >
                      <p className="text-xs font-medium text-muted-foreground">
                        {index + 1}. {step.label}
                      </p>
                      <p className="text-2xl font-semibold tabular-nums">
                        {step.count.toLocaleString('en-US')}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {index === 0 ? 'starting point' : rate ? `${rate} of step ${index}` : '—'}
                      </p>
                    </li>
                  );
                })}
              </ol>
            </Panel>
          ) : null}

          <MetricGrid label="Conversion funnel stages">
            {report.funnel.map((step) => (
              <MetricCard
                key={step.stage}
                label={step.label}
                value={step.count.toLocaleString('en-US')}
                detail={
                  step.stage === 'visit'
                    ? 'unique visitor/account identities that started a session or viewed a page; daily rows show the event count'
                    : step.stage === 'invoice_started'
                      ? 'distinct linked visitors or accounts with a first edit'
                      : step.stage === 'preview'
                        ? 'distinct visitors whose invoice form loaded (counted automatically, not a click)'
                        : step.stage === 'pdf_downloaded'
                          ? 'distinct linked visitors or accounts that downloaded a PDF'
                          : step.stage === 'email_entered'
                            ? 'free invoice visitors who typed an email to get the PDF (signups not included)'
                            : step.stage === 'email_verified'
                              ? 'free invoice requests (no account) whose email code was confirmed'
                              : step.stage === 'account_verified'
                                ? 'accounts that confirmed their signup email (matches the Signup report)'
                                : step.stage === 'pdf_delivered'
                                  ? 'distinct linked visitors, accounts, or requests delivered'
                                  : step.stage === 'signup'
                                    ? 'distinct linked visitors or accounts created'
                                    : step.stage === 'trial_started'
                                      ? 'distinct linked visitors or accounts that started the no-card Pro trial'
                                      : 'distinct linked visitors or accounts that paid for Pro after a trial'
                }
              />
            ))}
          </MetricGrid>

          <MetricGrid label="Invoice PDFs made (server count)">
            <MetricCard
              label="PDFs generated"
              value={report.daily
                .reduce((total, day) => total + (day.counts.pdf_generated ?? 0), 0)
                .toLocaleString('en-US')}
              detail="Every invoice PDF our server built and sent back (free no-signup downloads and signed-in accounts). Counted on the server, so ad blockers cannot hide it. Each download counts, so one person can add several. Counting started when this was released."
            />
          </MetricGrid>

          <MetricGrid label="Sign-up prompt after PDF download (E5)">
            {(
              [
                [
                  'signup_prompt_shown',
                  'Prompt shown',
                  'Times "Save this client" appeared right after a free PDF download (at most once per browser session, never for signed-in users).',
                ],
                [
                  'signup_prompt_clicked',
                  'Create free account clicked',
                  'Clicks on "Create free account" in the prompt (goes to /signup). Not a sign-up by itself: check the Signup report.',
                ],
                [
                  'signup_prompt_dismissed',
                  'No thanks',
                  'Times someone closed the prompt with "No thanks".',
                ],
                [
                  'sample_pdf_opened',
                  'Sample PDF opened',
                  'Opens of "See a sample PDF" on the free invoice page. Not counted as a download or a generated PDF.',
                ],
              ] as const
            ).map(([eventName, label, detail]) => (
              <MetricCard
                key={eventName}
                label={label}
                value={report.daily
                  .reduce((total, day) => total + (day.counts[eventName] ?? 0), 0)
                  .toLocaleString('en-US')}
                detail={detail}
              />
            ))}
          </MetricGrid>

          <MetricGrid label="Invoice form problems">
            <MetricCard
              label="Download blocked (missing info)"
              value={report.daily
                .reduce((total, day) => total + (day.counts.download_blocked ?? 0), 0)
                .toLocaleString('en-US')}
              detail="Browser sessions where someone pressed Download with a required field missing (item or price; before Dec 2026 also client name or an unconfirmed example price). Counted once per session."
            />
            <MetricCard
              label="Downloaded with defaults (E12)"
              value={report.daily
                .reduce((total, day) => total + (day.counts.download_with_defaults ?? 0), 0)
                .toLocaleString('en-US')}
              detail='Free invoice downloads that went through instead of being blocked: empty client name printed as "Client", or the example price used as shown. Counted once per session.'
            />
            {Object.entries(report.blockedReasons ?? {})
              .sort((a, b) => b[1] - a[1])
              .map(([code, count]) => (
                <MetricCard
                  key={code}
                  label={`Blocked: ${BLOCKED_REASON_LABELS[code] ?? code}`}
                  value={count.toLocaleString('en-US')}
                  detail="Blocked sessions that were missing this. One session can be missing several things."
                />
              ))}
          </MetricGrid>

          {report.pages ? <ProductPagesPanel pages={report.pages} /> : null}

          {report.sourceFunnel ? <SourceFunnelPanel rows={report.sourceFunnel} /> : null}

          {noEvents ? (
            <Panel
              title="No events yet"
              description="No usable ProductEvent records were found in this Eastern-time reporting window."
            >
              <EmptyState
                title="No recorded events in this window"
                description="Daily buckets below are honest zeroes. The funnel shows zero until real milestone events are persisted."
                icon={<BarChart3 className="size-5" />}
              />
            </Panel>
          ) : null}

          <Panel
            title="Daily event counts"
            description={`Eastern time, ${report.range.from} through ${report.range.to}. Every row is an ET calendar day; zeroes mean no persisted record for that event on that day.`}
          >
            <section
              className="overflow-x-auto rounded-xl"
              aria-label="Daily event counts table region"
            >
              <div className="min-w-[1120px]">
                <DataTable
                  label="Daily PaidQuick product event counts"
                  rows={report.daily}
                  columns={columns}
                  rowKey={(row) => row.date}
                  loading={loading}
                  error={error ? 'The report could not be loaded.' : undefined}
                  empty="No daily buckets are available."
                />
              </div>
            </section>
          </Panel>
        </>
      ) : null}
    </div>
  );
}
