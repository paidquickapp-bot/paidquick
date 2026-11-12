// @polsia:user-owned — saved estimate drafts shown beside hosted invoices.
'use client';

import { LoaderCircle, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useDashboardCopy, useUiLanguage } from '@/components/custom/ui-language';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { apiFetch } from '@/lib/api-client';
import { type EstimateListItem, estimateListResponseSchema } from '@/lib/contracts/estimate';
import { formatDashboardMoney } from '@/lib/i18n/dashboard-copy';

/** The server's message, or '' so the caller shows the localized fallback. */
function errorMessage(error: unknown): string {
  const cause = error instanceof Error ? error.cause : undefined;
  if (cause && typeof cause === 'object' && 'error' in cause) return String(cause.error);
  return '';
}

export function InvoiceEstimatesPanel() {
  const { language } = useUiLanguage();
  const dashboardCopy = useDashboardCopy();
  const copy = dashboardCopy.estimatesPanel;
  const money = (cents: number) => formatDashboardMoney(cents, 'USD', language);
  const [items, setItems] = useState<EstimateListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiFetch('/api/estimates', { schema: estimateListResponseSchema });
      setItems(response.items);
    } catch (loadError) {
      setError(errorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <Card>
      <CardHeader className="gap-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <CardTitle>{copy.title}</CardTitle>
            <CardDescription>{copy.description}</CardDescription>
          </div>
          <Button asChild type="button" size="sm">
            <Link href="/invoice?mode=estimate">{copy.create}</Link>
          </Button>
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
        ) : error !== null ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-destructive" role="alert">
              {error || copy.unavailable}
            </p>
            <Button type="button" variant="outline" size="sm" onClick={() => void load()}>
              <RefreshCw aria-hidden="true" /> {dashboardCopy.common.tryAgain}
            </Button>
          </div>
        ) : items.length === 0 ? (
          <p className="text-sm text-muted-foreground">{copy.empty}</p>
        ) : (
          <div className="grid gap-3">
            {items.map((item) => (
              <article
                className="grid gap-3 rounded-xl border border-border/70 p-4 sm:grid-cols-[1fr_auto] sm:items-center"
                key={item.id}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="break-words font-medium">
                      {copy.estimateNumber(item.estimateNumber)}
                    </p>
                    <Badge variant={item.status === 'draft' ? 'secondary' : 'outline'}>
                      {dashboardCopy.estimateStatus[item.status]}
                    </Badge>
                  </div>
                  <p className="mt-1 break-words text-sm text-muted-foreground">
                    {item.clientName} · {money(item.totalCents)}
                  </p>
                </div>
                {item.status === 'draft' ? (
                  <Button asChild type="button" variant="outline" size="sm">
                    <Link href={`/invoice?mode=estimate&estimateId=${encodeURIComponent(item.id)}`}>
                      {copy.reopenDraft}
                    </Link>
                  </Button>
                ) : (
                  <Button asChild type="button" variant="ghost" size="sm">
                    <Link href="/dashboard/estimates">{copy.viewEstimate}</Link>
                  </Button>
                )}
              </article>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
