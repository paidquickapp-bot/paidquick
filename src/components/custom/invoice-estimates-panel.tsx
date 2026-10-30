// @polsia:user-owned — saved estimate drafts shown beside hosted invoices.
'use client';

import { LoaderCircle, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { apiFetch } from '@/lib/api-client';
import { type EstimateListItem, estimateListResponseSchema } from '@/lib/contracts/estimate';

function money(cents: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);
}

function statusLabel(status: EstimateListItem['status']): string {
  return status.charAt(0).toUpperCase() + status.slice(1);
}

function errorMessage(error: unknown): string {
  const cause = error instanceof Error ? error.cause : undefined;
  if (cause && typeof cause === 'object' && 'error' in cause) return String(cause.error);
  return 'Saved estimates are unavailable right now. Check your sign-in and Pro access.';
}

export function InvoiceEstimatesPanel() {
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
            <CardTitle>Saved estimates</CardTitle>
            <CardDescription>
              Private estimate drafts stay separate from hosted invoices. Reopen a draft to keep
              editing it in the invoice editor.
            </CardDescription>
          </div>
          <Button asChild type="button" size="sm">
            <Link href="/invoice?mode=estimate">Create estimate</Link>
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
            Loading saved estimates…
          </p>
        ) : error ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
            <Button type="button" variant="outline" size="sm" onClick={() => void load()}>
              <RefreshCw aria-hidden="true" /> Try again
            </Button>
          </div>
        ) : items.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No saved estimates yet. Create one from the invoice editor when you need a private
            estimate draft.
          </p>
        ) : (
          <div className="grid gap-3">
            {items.map((item) => (
              <article
                className="grid gap-3 rounded-xl border border-border/70 p-4 sm:grid-cols-[1fr_auto] sm:items-center"
                key={item.id}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="break-words font-medium">Estimate {item.estimateNumber}</p>
                    <Badge variant={item.status === 'draft' ? 'secondary' : 'outline'}>
                      {statusLabel(item.status)}
                    </Badge>
                  </div>
                  <p className="mt-1 break-words text-sm text-muted-foreground">
                    {item.clientName} · {money(item.totalCents)}
                  </p>
                </div>
                {item.status === 'draft' ? (
                  <Button asChild type="button" variant="outline" size="sm">
                    <Link href={`/invoice?mode=estimate&estimateId=${encodeURIComponent(item.id)}`}>
                      Reopen draft
                    </Link>
                  </Button>
                ) : (
                  <Button asChild type="button" variant="ghost" size="sm">
                    <Link href="/dashboard/estimates">View estimate</Link>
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
