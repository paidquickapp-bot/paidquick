// @polsia:user-owned — private admin UI for owner and test report exclusions.

'use client';

import { LoaderCircle, Plus, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/custom/app-ui/page-header';
import { Panel } from '@/components/custom/app-ui/panel';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { apiFetch } from '@/lib/api-client';
import {
  type ReportExclusionItem,
  reportExclusionListSchema,
  reportExclusionMutationResponseSchema,
  reportExclusionRemovalResponseSchema,
} from '@/lib/contracts/report-exclusions';

function errorMessage(cause: unknown): string {
  if (!(cause instanceof Error) || !cause.cause || typeof cause.cause !== 'object') {
    return 'The exclusion list could not be updated.';
  }
  const body = cause.cause as { error?: unknown; errors?: { email?: unknown } };
  if (typeof body.errors?.email === 'string') return body.errors.email;
  if (typeof body.error === 'string') return body.error;
  return 'The exclusion list could not be updated.';
}

export function ReportExclusionsPanel() {
  const [items, setItems] = useState<ReportExclusionItem[] | null>(null);
  const [email, setEmail] = useState('');
  const [busyEmail, setBusyEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await apiFetch('/api/admin/report-exclusions', {
        schema: reportExclusionListSchema,
      });
      setItems(result.items);
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadItems();
  }, [loadItems]);

  async function addExclusion(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) return;
    setBusyEmail(normalizedEmail);
    setError(null);
    try {
      const result = await apiFetch('/api/admin/report-exclusions', {
        method: 'POST',
        body: JSON.stringify({ email: normalizedEmail }),
        schema: reportExclusionMutationResponseSchema,
      });
      setItems((current) =>
        [...(current ?? []).filter((item) => item.email !== result.item.email), result.item].sort(
          (left, right) => left.email.localeCompare(right.email),
        ),
      );
      setEmail('');
      toast.success('Report exclusion added.');
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusyEmail(null);
    }
  }

  async function removeExclusion(item: ReportExclusionItem) {
    setBusyEmail(item.email);
    setError(null);
    try {
      await apiFetch('/api/admin/report-exclusions', {
        method: 'DELETE',
        body: JSON.stringify({ email: item.email }),
        schema: reportExclusionRemovalResponseSchema,
      });
      setItems((current) => (current ?? []).filter((entry) => entry.email !== item.email));
      toast.success('Report exclusion removed. Existing account and event records were kept.');
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusyEmail(null);
    }
  }

  return (
    <div className="app-ui" data-density="compact">
      <PageHeader
        title="Report exclusions"
        description="Manage case-insensitive owner and test email rules used by the signup, event, invoice PDF, TikTok, and funnel reports."
      />

      <Panel
        title="Add an email exclusion"
        description="An address applies to matching accounts and linked visitor IDs. Use *@example.invalid to exclude every address at that domain."
      >
        <form className="flex flex-col gap-3 sm:flex-row sm:items-end" onSubmit={addExclusion}>
          <div className="flex-1 space-y-2">
            <Label htmlFor="report-exclusion-email">Email address or domain rule</Label>
            <Input
              id="report-exclusion-email"
              name="email"
              type="text"
              autoComplete="email"
              placeholder="owner@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              maxLength={320}
              required
              disabled={busyEmail !== null}
            />
          </div>
          <Button type="submit" disabled={busyEmail !== null || email.trim().length === 0}>
            <Plus aria-hidden="true" />
            Add exclusion
          </Button>
        </form>
        {error ? (
          <p className="mt-3 text-sm text-destructive" role="alert">
            {error}
          </p>
        ) : null}
      </Panel>

      <Panel
        title="Active exclusions"
        description="Changing this list only changes report visibility. It does not delete accounts, event rows, or invoice PDF ledger records."
      >
        {loading && items === null ? (
          <p
            className="flex min-h-24 items-center gap-2 text-sm text-muted-foreground"
            aria-live="polite"
          >
            <LoaderCircle
              className="size-4 animate-spin motion-reduce:animate-none"
              aria-hidden="true"
            />
            Loading exclusions…
          </p>
        ) : error && items === null ? (
          <div className="space-y-3">
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
            <Button type="button" variant="outline" onClick={() => void loadItems()}>
              Try again
            </Button>
          </div>
        ) : items?.length ? (
          <ul className="divide-y divide-border rounded-lg border border-border">
            {items.map((item) => (
              <li
                key={item.email}
                className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="break-all font-medium">{item.email}</p>
                  <p className="text-xs text-muted-foreground">
                    {item.isDefault ? 'Default owner/test rule' : 'Custom rule'}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void removeExclusion(item)}
                  disabled={busyEmail !== null}
                  aria-label={`Remove ${item.email}`}
                  className="self-end sm:self-auto"
                >
                  <Trash2 aria-hidden="true" />
                  Remove
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">No email exclusions are active.</p>
        )}
      </Panel>
    </div>
  );
}
