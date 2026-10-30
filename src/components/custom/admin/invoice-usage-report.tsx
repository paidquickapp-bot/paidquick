// @polsia:user-owned — private monthly invoice PDF usage report UI.

'use client';

import { LoaderCircle, RefreshCw, ShieldAlert } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ReportDateFilter } from '@/components/custom/admin/report-date-filter';
import { EmptyState } from '@/components/custom/app-ui/empty-state';
import { PageHeader } from '@/components/custom/app-ui/page-header';
import { Panel } from '@/components/custom/app-ui/panel';
import { StatusBadge } from '@/components/custom/app-ui/status-badge';
import { Button } from '@/components/ui/button';
import { apiFetch } from '@/lib/api-client';
import {
  type InvoiceUsageReport as InvoiceUsageReportData,
  invoiceUsageReportSchema,
} from '@/lib/contracts/invoice-usage-report';

function formatDate(value: string | null): string {
  if (!value) return 'Unavailable';
  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'UTC',
  }).format(new Date(value));
}

function identityLabel(type: InvoiceUsageReportData['rows'][number]['identityType']): string {
  return type === 'signed_in_user' ? 'Signed-in user' : 'Guest email';
}

export function InvoiceUsageReport() {
  const [report, setReport] = useState<InvoiceUsageReportData | null>(null);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [appliedRange, setAppliedRange] = useState({ start: '', end: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<'unauthorized' | 'forbidden' | 'failed' | null>(null);

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (appliedRange.start && appliedRange.end) {
        params.set('start', appliedRange.start);
        params.set('end', appliedRange.end);
      }
      setReport(
        await apiFetch(`/api/admin/invoice-usage?${params.toString()}`, {
          schema: invoiceUsageReportSchema,
        }),
      );
    } catch (cause) {
      const body =
        cause instanceof Error && cause.cause && typeof cause.cause === 'object'
          ? String((cause.cause as { error?: unknown }).error ?? '')
          : '';
      setError(
        body.toLowerCase().includes('unauthorized')
          ? 'unauthorized'
          : body.toLowerCase().includes('forbidden')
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
    setAppliedRange({ start: startDate, end: endDate });
  }

  function clearRange() {
    setStartDate('');
    setEndDate('');
    setAppliedRange({ start: '', end: '' });
  }

  return (
    <div className="app-ui" data-density="compact">
      <PageHeader
        title="Invoice PDF usage"
        description="Successful and pending free-PDF activity in a validated UTC date range, with configured owner/test exclusions removed."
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

      {loading && !report ? (
        <div className="flex min-h-48 items-center justify-center rounded-xl border border-border bg-card">
          <p className="flex items-center gap-2 text-sm text-muted-foreground" aria-live="polite">
            <LoaderCircle
              className="size-4 animate-spin motion-reduce:animate-none"
              aria-hidden="true"
            />
            Loading usage report…
          </p>
        </div>
      ) : error ? (
        <section
          aria-labelledby="invoice-usage-error-title"
          className="flex flex-col items-start gap-4 rounded-xl border border-border bg-card p-6"
        >
          <div>
            <h2 id="invoice-usage-error-title" className="text-base font-semibold">
              {error === 'forbidden'
                ? 'Admin access required'
                : error === 'unauthorized'
                  ? 'Sign in required'
                  : 'Usage report unavailable'}
            </h2>
            <p className="mt-2 text-sm text-muted-foreground" role="alert">
              {error === 'forbidden'
                ? 'Your account is signed in but does not have permission to view this report.'
                : error === 'unauthorized'
                  ? 'Sign in with an authorized admin account to view this report.'
                  : 'The live usage report could not be loaded.'}
            </p>
          </div>
          {error === 'failed' ? (
            <Button type="button" variant="outline" onClick={() => void loadReport()}>
              Try again
            </Button>
          ) : null}
        </section>
      ) : report && report.rows.length === 0 ? (
        <EmptyState
          title="No identities recorded"
          description="Signed-in users and guest invoice email identities will appear here when they exist."
          icon={<ShieldAlert className="size-5" />}
        />
      ) : report ? (
        <Panel
          title={`Usage from ${report.period.start} through ${report.period.end} UTC`}
          description={`${report.totals.used.toLocaleString('en-US')} successful PDF(s), ${report.totals.reserved.toLocaleString('en-US')} pending reservation(s).`}
        >
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full min-w-[760px] text-left text-sm">
              <caption className="sr-only">Monthly invoice PDF usage by identity</caption>
              <thead className="bg-muted text-muted-foreground">
                <tr>
                  <th scope="col" className="p-3 font-medium">
                    Email
                  </th>
                  <th scope="col" className="p-3 font-medium">
                    Identity type
                  </th>
                  <th scope="col" className="p-3 font-medium">
                    Free PDFs used
                  </th>
                  <th scope="col" className="p-3 font-medium">
                    Last successful download (UTC)
                  </th>
                  <th scope="col" className="p-3 font-medium">
                    Limit
                  </th>
                </tr>
              </thead>
              <tbody>
                {report?.rows.map((row) => (
                  <tr key={row.id} className="border-t border-border align-top">
                    <td className="p-3 font-medium text-foreground">{row.email}</td>
                    <td className="p-3 text-muted-foreground">{identityLabel(row.identityType)}</td>
                    <td className="p-3 tabular-nums">
                      {row.used} / {row.limit}
                    </td>
                    <td className="p-3 text-muted-foreground">
                      {formatDate(row.lastSuccessfulDownloadAt)}
                    </td>
                    <td className="p-3">
                      <StatusBadge tone={row.reachedLimit ? 'warning' : 'positive'}>
                        {row.reachedLimit ? 'Reached' : row.reserved > 0 ? 'Pending' : 'Available'}
                      </StatusBadge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      ) : null}
    </div>
  );
}
