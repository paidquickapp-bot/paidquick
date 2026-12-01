// @polsia:user-owned — private live signup report UI.

'use client';

import { Download, LoaderCircle, RefreshCw, Users } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ReportDateFilter } from '@/components/custom/admin/report-date-filter';
import { EmptyState } from '@/components/custom/app-ui/empty-state';
import { MetricCard, MetricGrid } from '@/components/custom/app-ui/metrics';
import { PageHeader } from '@/components/custom/app-ui/page-header';
import { Panel } from '@/components/custom/app-ui/panel';
import { StatusBadge } from '@/components/custom/app-ui/status-badge';
import { Button } from '@/components/ui/button';
import { apiFetch } from '@/lib/api-client';
import { marketingContactExportSchema } from '@/lib/contracts/marketing-contact-export';
import {
  type SignupReport as SignupReportData,
  signupReportSchema,
} from '@/lib/contracts/signup-report';

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'UTC',
  }).format(new Date(value));
}

function planLabel(plan: SignupReportData['accounts']['items'][number]['plan']) {
  return {
    free: 'Free',
    pro_trial: 'Pro trial',
    paying_pro: 'Paying Pro',
    unavailable: 'Billing unresolved',
  }[plan];
}

function planTone(plan: SignupReportData['accounts']['items'][number]['plan']) {
  return plan === 'paying_pro' ? 'positive' : plan === 'pro_trial' ? 'info' : 'neutral';
}

function marketingConsentLabel(
  consent: SignupReportData['accounts']['items'][number]['marketingConsent'],
) {
  return {
    opted_in: 'Opted in',
    opted_out: 'Opted out',
    not_opted_in: 'Not opted in',
  }[consent];
}

function Pagination({
  page,
  totalPages,
  onPageChange,
  label,
}: {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  label: string;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
      <p className="text-sm text-muted-foreground" aria-live="polite">
        Page {page} of {totalPages}
      </p>
      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          aria-label={`Previous ${label} page`}
        >
          Previous
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          aria-label={`Next ${label} page`}
        >
          Next
        </Button>
      </div>
    </div>
  );
}

export function SignupReport() {
  const [report, setReport] = useState<SignupReportData | null>(null);
  const [page, setPage] = useState(1);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [appliedRange, setAppliedRange] = useState({ start: '', end: '' });
  const [exporting, setExporting] = useState(false);
  const [exportMessage, setExportMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<'unauthorized' | 'forbidden' | 'failed' | null>(null);

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ page: String(page) });
      if (appliedRange.start && appliedRange.end) {
        params.set('start', appliedRange.start);
        params.set('end', appliedRange.end);
      }
      const next = await apiFetch(`/api/admin/signup-report?${params.toString()}`, {
        schema: signupReportSchema,
      });
      setReport(next);
      setPage(next.accounts.page);
    } catch (cause) {
      const status =
        cause instanceof Error && cause.cause && typeof cause.cause === 'object'
          ? String((cause.cause as { error?: unknown }).error ?? '')
          : '';
      setError(
        status.toLowerCase().includes('unauthorized')
          ? 'unauthorized'
          : status.toLowerCase().includes('forbidden')
            ? 'forbidden'
            : 'failed',
      );
    } finally {
      setLoading(false);
    }
  }, [appliedRange.end, appliedRange.start, page]);

  useEffect(() => {
    void loadReport();
  }, [loadReport]);

  const changePage = (nextPage: number) => {
    setPage(nextPage);
  };
  function applyRange() {
    setAppliedRange({ start: startDate, end: endDate });
    setPage(1);
  }

  function clearRange() {
    setStartDate('');
    setEndDate('');
    setAppliedRange({ start: '', end: '' });
    setPage(1);
  }

  async function downloadCsv() {
    if (exporting) return;
    setExporting(true);
    setExportMessage('');
    try {
      const params = new URLSearchParams();
      if (appliedRange.start && appliedRange.end) {
        params.set('start', appliedRange.start);
        params.set('end', appliedRange.end);
      }
      const result = await apiFetch(`/api/admin/marketing-contacts?${params.toString()}`, {
        schema: marketingContactExportSchema,
      });
      const blobUrl = URL.createObjectURL(
        new Blob([result.csv], { type: 'text/csv;charset=utf-8' }),
      );
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = result.filename;
      link.click();
      URL.revokeObjectURL(blobUrl);
      setExportMessage(`${result.records.toLocaleString('en-US')} opted-in contact(s) exported.`);
    } catch {
      setExportMessage('The consent-filtered CSV could not be downloaded.');
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="app-ui" data-density="compact">
      <PageHeader
        title="Signup report"
        description="Live account signups with QA markers, configured owner/test email exclusions, and guest invoice leads excluded. Dates and totals use UTC."
        actions={
          <div className="flex flex-wrap gap-2">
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
            <Button type="button" onClick={() => void downloadCsv()} disabled={exporting}>
              <Download aria-hidden="true" />
              {exporting ? 'Preparing…' : 'Download CSV'}
            </Button>
          </div>
        }
      />

      <ReportDateFilter
        start={startDate}
        end={endDate}
        onStartChange={setStartDate}
        onEndChange={setEndDate}
        onApply={applyRange}
        onClear={clearRange}
        busy={loading || exporting}
      />
      {exportMessage ? (
        <output className="text-sm text-muted-foreground">{exportMessage}</output>
      ) : null}

      {loading && !report ? (
        <div className="flex min-h-48 items-center justify-center rounded-xl border border-border bg-card">
          <p className="flex items-center gap-2 text-sm text-muted-foreground" aria-live="polite">
            <LoaderCircle
              className="size-4 animate-spin motion-reduce:animate-none"
              aria-hidden="true"
            />
            Loading signup report…
          </p>
        </div>
      ) : error ? (
        <Panel
          title={
            error === 'forbidden'
              ? 'Admin access required'
              : error === 'unauthorized'
                ? 'Sign in required'
                : 'Signup report unavailable'
          }
        >
          <div className="flex flex-col items-start gap-4">
            <p className="text-sm text-muted-foreground" role="alert">
              {error === 'forbidden'
                ? 'Your account is signed in but does not have permission to view this report.'
                : error === 'unauthorized'
                  ? 'Sign in with an authorized admin account to view this report.'
                  : 'The live report could not be loaded. No email was sent.'}
            </p>
            {error === 'failed' ? (
              <Button type="button" variant="outline" onClick={() => void loadReport()}>
                Try again
              </Button>
            ) : null}
          </div>
        </Panel>
      ) : report ? (
        <>
          <MetricGrid label="Signup totals">
            <MetricCard
              label="Today"
              value={report.totals.today.toLocaleString('en-US')}
              detail="UTC calendar day"
            />
            <MetricCard
              label="Last 7 days"
              value={report.totals.last7Days.toLocaleString('en-US')}
              detail="Inclusive of today, UTC"
            />
            <MetricCard
              label="This month"
              value={report.totals.currentMonth.toLocaleString('en-US')}
              detail="Current UTC month"
            />
            <MetricCard
              label="All time"
              value={report.totals.allTime.toLocaleString('en-US')}
              detail="Accounts in active range"
            />
          </MetricGrid>

          <MetricGrid label="Verification and plan totals">
            <MetricCard label="Verified" value={report.totals.verified.toLocaleString('en-US')} />
            <MetricCard
              label="Unverified"
              value={report.totals.unverified.toLocaleString('en-US')}
            />
            <MetricCard label="Free" value={report.totals.free.toLocaleString('en-US')} />
            <MetricCard label="Pro trial" value={report.totals.proTrial.toLocaleString('en-US')} />
            <MetricCard
              label="Paying Pro"
              value={report.totals.payingPro.toLocaleString('en-US')}
            />
            <MetricCard
              label="Billing unresolved"
              value={report.totals.billingUnavailable.toLocaleString('en-US')}
              detail="See each account for its lookup reason"
            />
          </MetricGrid>

          <Panel
            title="Account signups"
            description={`User email, signup date, attribution, verification, plan, PDF usage, and consent for ${report.range.start && report.range.end ? `${report.range.start} through ${report.range.end} UTC` : 'all available dates'}. QA/test accounts and configured exclusions are removed.`}
          >
            {report.accounts.items.length === 0 ? (
              <EmptyState
                title="No account signups"
                description="No non-QA account signups are in this date range."
                icon={<Users className="size-5" />}
              />
            ) : (
              <>
                <div className="overflow-x-auto rounded-lg border border-border">
                  <table className="w-full min-w-[900px] text-left text-sm">
                    <caption className="sr-only">Paginated account signup list</caption>
                    <thead className="bg-muted text-muted-foreground">
                      <tr>
                        <th scope="col" className="p-3 font-medium">
                          Email
                        </th>
                        <th scope="col" className="p-3 font-medium">
                          Signed up (UTC)
                        </th>
                        <th scope="col" className="p-3 font-medium">
                          Verification
                        </th>
                        <th scope="col" className="p-3 font-medium">
                          Attribution
                        </th>
                        <th scope="col" className="p-3 font-medium">
                          Plan
                        </th>
                        <th scope="col" className="p-3 font-medium">
                          Free PDFs / month
                        </th>
                        <th scope="col" className="p-3 font-medium">
                          Marketing consent
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.accounts.items.map((account) => (
                        <tr key={account.id} className="border-t border-border align-top">
                          <td className="p-3 font-medium text-foreground">{account.email}</td>
                          <td className="whitespace-nowrap p-3 text-muted-foreground">
                            <time dateTime={account.createdAt}>
                              {formatDate(account.createdAt)}
                            </time>
                          </td>
                          <td className="p-3">
                            <StatusBadge tone={account.emailVerified ? 'positive' : 'warning'}>
                              {account.emailVerified ? 'Verified' : 'Unverified'}
                            </StatusBadge>
                          </td>
                          <td className="p-3 text-muted-foreground">
                            {account.attributionSource ?? 'Unattributed'}
                            {account.attributionDetail ? (
                              <p className="mt-1 max-w-xs break-words text-xs">
                                {account.attributionDetail}
                              </p>
                            ) : null}
                            {account.firstTouchSource ? (
                              <p className="mt-1 max-w-xs break-words text-xs">
                                First touch: {account.firstTouchSource}
                                {account.firstTouchTags ? ` (${account.firstTouchTags})` : ''}
                              </p>
                            ) : null}
                          </td>
                          <td className="p-3">
                            <StatusBadge tone={planTone(account.plan)}>
                              {planLabel(account.plan)}
                            </StatusBadge>
                            {account.billingPlan ? (
                              <p className="mt-2 text-xs text-muted-foreground">
                                Billing plan: {account.billingPlan}
                              </p>
                            ) : null}
                            {account.billingStatusReason ? (
                              <p className="mt-2 max-w-xs text-xs text-muted-foreground">
                                {account.billingStatusReason}
                              </p>
                            ) : null}
                          </td>
                          <td className="p-3 tabular-nums">{account.pdfsUsedThisMonth}</td>
                          <td className="p-3 text-muted-foreground">
                            {marketingConsentLabel(account.marketingConsent)}
                            {account.marketingConsentAt
                              ? ` · ${formatDate(account.marketingConsentAt)}`
                              : ''}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="mt-4">
                  <Pagination
                    page={report.accounts.page}
                    totalPages={report.accounts.totalPages}
                    onPageChange={changePage}
                    label="account"
                  />
                </div>
              </>
            )}
          </Panel>
        </>
      ) : null}
    </div>
  );
}
