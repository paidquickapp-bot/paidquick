// @polsia:user-owned — private TikTok campaign reporting island.

'use client';

import { LoaderCircle, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { MetricCard, MetricGrid } from '@/components/custom/app-ui/metrics';
import { Panel } from '@/components/custom/app-ui/panel';
import { Button } from '@/components/ui/button';
import { apiFetch } from '@/lib/api-client';
import {
  type TikTokCampaignReport as TikTokCampaignReportData,
  tiktokCampaignReportSchema,
} from '@/lib/contracts/tiktok-campaign';

function reportError(error: unknown): 'unauthorized' | 'forbidden' | 'failed' {
  const message =
    error instanceof Error && error.cause && typeof error.cause === 'object'
      ? String((error.cause as { error?: unknown }).error ?? '')
      : '';
  const normalized = message.toLowerCase();
  if (normalized.includes('unauthorized')) return 'unauthorized';
  if (normalized.includes('forbidden')) return 'forbidden';
  return 'failed';
}

export function TikTokCampaignReport() {
  const [report, setReport] = useState<TikTokCampaignReportData | null>(null);
  const [error, setError] = useState<'unauthorized' | 'forbidden' | 'failed' | null>(null);
  const [loading, setLoading] = useState(true);

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setReport(
        await apiFetch('/api/admin/analytics/tiktok', { schema: tiktokCampaignReportSchema }),
      );
    } catch (cause) {
      setReport(null);
      setError(reportError(cause));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadReport();
  }, [loadReport]);

  return (
    <section className="app-ui" data-density="compact" aria-labelledby="tiktok-report-title">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="tiktok-report-title" className="text-xl font-semibold tracking-tight">
            TikTok campaign
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            First-party attribution from verified TikTok URL parameters for the last 30 days. Test,
            bot, and configured owner/test exclusions are removed.
          </p>
        </div>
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
      </div>
      {loading && !report ? (
        <div className="flex min-h-28 items-center justify-center rounded-xl border border-border bg-card">
          <p className="flex items-center gap-2 text-sm text-muted-foreground" aria-live="polite">
            <LoaderCircle
              className="size-4 animate-spin motion-reduce:animate-none"
              aria-hidden="true"
            />
            Loading TikTok campaign data…
          </p>
        </div>
      ) : error ? (
        <Panel
          title={error === 'forbidden' ? 'Admin access required' : 'Campaign report unavailable'}
          description={
            error === 'unauthorized'
              ? 'Sign in with an authorized admin account to view this report.'
              : error === 'forbidden'
                ? 'Your account does not have permission to view this report.'
                : 'Try the report again. Landing pages continue to work if telemetry is unavailable.'
          }
        >
          <p className="text-sm text-muted-foreground" role="alert">
            The private TikTok report did not return usable counts.
          </p>
        </Panel>
      ) : report ? (
        <MetricGrid label="TikTok campaign conversion stages">
          <MetricCard
            label="Attributed visitors"
            value={report.visits.toLocaleString('en-US')}
            detail="distinct visitor/account identities with a page_view carrying verified TikTok attribution"
          />
          <MetricCard
            label="Signups"
            value={report.signups.toLocaleString('en-US')}
            detail="accounts attributed to TikTok"
          />
          <MetricCard
            label="Trial starts"
            value={report.trialStarts.toLocaleString('en-US')}
            detail="monthly Pro trials attributed to TikTok"
          />
          <MetricCard
            label="Paid conversions"
            value={report.paidConversions.toLocaleString('en-US')}
            detail="trial conversions attributed to TikTok"
          />
        </MetricGrid>
      ) : null}
      <p className="mt-4 text-sm text-muted-foreground">
        Campaign destination URL: not verified. The repo and publicly discoverable campaign material
        did not expose the configured ad destination, and TikTok Ads Manager campaign access was
        unavailable. The in-app /tiktok route is not treated as destination evidence.
      </p>
    </section>
  );
}
