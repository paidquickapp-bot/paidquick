// @polsia:user-owned — Pro invoice defaults settings island.
'use client';

import { LoaderCircle, Settings2 } from 'lucide-react';
import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { DashboardCard } from '@/components/custom/dashboard/dashboard-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { apiFetch } from '@/lib/api-client';
import {
  type InvoiceDefaults,
  invoiceDefaultsResponseSchema,
  invoiceDefaultsUpdateSchema,
} from '@/lib/contracts/invoice-defaults';

type FieldErrors = Partial<Record<keyof InvoiceDefaults | 'form', string>>;

function errorDetails(error: unknown): { status: number | null; fields: FieldErrors } {
  if (!(error instanceof Error)) return { status: null, fields: {} };
  const statusMatch = /\((\d{3})\)/.exec(error.message);
  const cause = error.cause;
  if (!cause || typeof cause !== 'object') {
    return { status: statusMatch?.[1] ? Number(statusMatch[1]) : null, fields: {} };
  }
  const errors = (cause as { errors?: unknown }).errors;
  return {
    status: statusMatch?.[1] ? Number(statusMatch[1]) : null,
    fields: errors && typeof errors === 'object' ? (errors as FieldErrors) : {},
  };
}

export function InvoiceDefaultsSettings() {
  const [defaults, setDefaults] = useState<InvoiceDefaults | null>(null);
  const [nextNumber, setNextNumber] = useState('INV-001');
  const [nextEstimateNumber, setNextEstimateNumber] = useState('EST-1001');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});

  const load = useCallback(async () => {
    setLoading(true);
    setErrors({});
    try {
      const response = await apiFetch('/api/invoice-defaults', {
        schema: invoiceDefaultsResponseSchema,
      });
      setDefaults(response.defaults);
      setNextNumber(response.nextNumber);
      setNextEstimateNumber(response.nextEstimateNumber);
    } catch {
      setErrors({ form: 'We could not load your invoice defaults.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!defaults) return;
    setErrors({});
    const parsed = invoiceDefaultsUpdateSchema.safeParse({
      ...defaults,
      numberPrefix: defaults.numberPrefix.trim(),
      nextSequence: Number(defaults.nextSequence),
      estimateNumberPrefix: defaults.estimateNumberPrefix.trim(),
      estimateNextSequence: Number(defaults.estimateNextSequence),
      paymentTermsDays: Number(defaults.paymentTermsDays),
      lateFeeDays: Number(defaults.lateFeeDays),
      timeZone: defaults.timeZone?.trim() || null,
    });
    if (!parsed.success) {
      const next: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (typeof field === 'string' && !next[field as keyof FieldErrors]) {
          next[field as keyof FieldErrors] = issue.message;
        }
      }
      setErrors(next);
      return;
    }
    setSaving(true);
    try {
      const response = await apiFetch('/api/invoice-defaults', {
        method: 'PUT',
        body: JSON.stringify(parsed.data),
        schema: invoiceDefaultsResponseSchema,
      });
      setDefaults(response.defaults);
      setNextNumber(response.nextNumber);
      setNextEstimateNumber(response.nextEstimateNumber);
      toast.success('Invoice defaults saved');
    } catch (error) {
      const details = errorDetails(error);
      setErrors({
        ...details.fields,
        form: details.fields.form ?? 'We could not save these defaults.',
      });
      toast.error('Could not save invoice defaults');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <DashboardCard
        title="Invoice defaults"
        description="Set separate invoice and estimate numbering for new PaidQuick Pro records."
        action={<Settings2 className="size-5 text-primary" aria-hidden="true" />}
      >
        <p className="flex items-center gap-2 text-sm text-muted-foreground" aria-live="polite">
          <LoaderCircle
            className="size-4 animate-spin motion-reduce:animate-none"
            aria-hidden="true"
          />
          Loading your defaults…
        </p>
      </DashboardCard>
    );
  }

  if (!defaults) {
    return (
      <DashboardCard
        title="Invoice defaults"
        description="Set separate invoice and estimate numbering for new PaidQuick Pro records."
        action={<Settings2 className="size-5 text-primary" aria-hidden="true" />}
      >
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-sm text-destructive" role="alert">
            {errors.form}
          </p>
          <Button type="button" variant="outline" size="sm" onClick={() => void load()}>
            Try again
          </Button>
        </div>
      </DashboardCard>
    );
  }

  return (
    <DashboardCard
      title="Invoice defaults"
      description="Set separate invoice and estimate numbering for new PaidQuick Pro records."
      action={<Settings2 className="size-5 text-primary" aria-hidden="true" />}
    >
      <form className="grid gap-4" onSubmit={(event) => void save(event)}>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="grid gap-2">
            <label htmlFor="invoice-default-prefix" className="text-sm font-medium">
              Number prefix
            </label>
            <Input
              id="invoice-default-prefix"
              value={defaults.numberPrefix}
              onChange={(event) => setDefaults({ ...defaults, numberPrefix: event.target.value })}
              aria-invalid={Boolean(errors.numberPrefix)}
            />
            {errors.numberPrefix ? (
              <p className="text-xs text-destructive" role="alert">
                {errors.numberPrefix}
              </p>
            ) : null}
          </div>
          <div className="grid gap-2">
            <label htmlFor="invoice-default-sequence" className="text-sm font-medium">
              Next invoice sequence
            </label>
            <Input
              id="invoice-default-sequence"
              type="number"
              min="1"
              value={defaults.nextSequence}
              onChange={(event) =>
                setDefaults({ ...defaults, nextSequence: Number(event.target.value) })
              }
              aria-invalid={Boolean(errors.nextSequence)}
            />
            {errors.nextSequence ? (
              <p className="text-xs text-destructive" role="alert">
                {errors.nextSequence}
              </p>
            ) : null}
          </div>
          <div className="grid gap-2">
            <label htmlFor="estimate-default-prefix" className="text-sm font-medium">
              Estimate prefix
            </label>
            <Input
              id="estimate-default-prefix"
              value={defaults.estimateNumberPrefix}
              onChange={(event) =>
                setDefaults({ ...defaults, estimateNumberPrefix: event.target.value })
              }
              aria-invalid={Boolean(errors.estimateNumberPrefix)}
            />
            {errors.estimateNumberPrefix ? (
              <p className="text-xs text-destructive" role="alert">
                {errors.estimateNumberPrefix}
              </p>
            ) : null}
          </div>
          <div className="grid gap-2">
            <label htmlFor="estimate-default-sequence" className="text-sm font-medium">
              Next estimate sequence
            </label>
            <Input
              id="estimate-default-sequence"
              type="number"
              min="1"
              value={defaults.estimateNextSequence}
              onChange={(event) =>
                setDefaults({ ...defaults, estimateNextSequence: Number(event.target.value) })
              }
              aria-invalid={Boolean(errors.estimateNextSequence)}
            />
            {errors.estimateNextSequence ? (
              <p className="text-xs text-destructive" role="alert">
                {errors.estimateNextSequence}
              </p>
            ) : null}
          </div>
          <div className="grid gap-2">
            <label htmlFor="invoice-default-terms" className="text-sm font-medium">
              Payment terms (days)
            </label>
            <Input
              id="invoice-default-terms"
              type="number"
              min="0"
              max="365"
              value={defaults.paymentTermsDays}
              onChange={(event) =>
                setDefaults({ ...defaults, paymentTermsDays: Number(event.target.value) })
              }
              aria-invalid={Boolean(errors.paymentTermsDays)}
            />
            {errors.paymentTermsDays ? (
              <p className="text-xs text-destructive" role="alert">
                {errors.paymentTermsDays}
              </p>
            ) : null}
          </div>
          <div className="grid gap-2 sm:col-span-3">
            <label htmlFor="invoice-default-time-zone" className="text-sm font-medium">
              Reminder timezone
            </label>
            <Input
              id="invoice-default-time-zone"
              value={defaults.timeZone ?? ''}
              onChange={(event) =>
                setDefaults({ ...defaults, timeZone: event.target.value || null })
              }
              placeholder="America/New_York"
              aria-invalid={Boolean(errors.timeZone)}
            />
            <p className="text-xs text-muted-foreground">
              Use an IANA timezone such as America/New_York. Leave blank to use America/New_York.
            </p>
            {errors.timeZone ? (
              <p className="text-xs text-destructive" role="alert">
                {errors.timeZone}
              </p>
            ) : null}
          </div>
        </div>
        <div className="grid gap-4 rounded-lg border border-border/70 p-4 sm:grid-cols-[minmax(0,1fr)_12rem] sm:items-end">
          <div className="grid gap-1">
            <label
              htmlFor="invoice-default-late-fee"
              className="flex items-center gap-3 text-sm font-medium"
            >
              <input
                id="invoice-default-late-fee"
                type="checkbox"
                checked={defaults.lateFeeEnabled}
                onChange={(event) =>
                  setDefaults({ ...defaults, lateFeeEnabled: event.target.checked })
                }
                className="size-4 accent-primary"
              />
              Add an automatic late fee to new hosted invoices
            </label>
            <p className="text-xs text-muted-foreground">
              Optional placeholder policy: a one-time 5% fee after the selected number of overdue
              calendar days. Existing invoices keep their issued terms.
            </p>
            {errors.lateFeeEnabled ? (
              <p className="text-xs text-destructive" role="alert">
                {errors.lateFeeEnabled}
              </p>
            ) : null}
          </div>
          <div className="grid gap-2">
            <label htmlFor="invoice-default-late-fee-days" className="text-sm font-medium">
              Days overdue
            </label>
            <Input
              id="invoice-default-late-fee-days"
              type="number"
              min="1"
              max="365"
              value={defaults.lateFeeDays}
              onChange={(event) =>
                setDefaults({ ...defaults, lateFeeDays: Number(event.target.value) })
              }
              aria-invalid={Boolean(errors.lateFeeDays)}
            />
            {errors.lateFeeDays ? (
              <p className="text-xs text-destructive" role="alert">
                {errors.lateFeeDays}
              </p>
            ) : null}
          </div>
        </div>
        <div className="grid gap-2">
          <label htmlFor="invoice-default-notes" className="text-sm font-medium">
            Default notes
          </label>
          <Textarea
            id="invoice-default-notes"
            value={defaults.defaultNotes}
            onChange={(event) => setDefaults({ ...defaults, defaultNotes: event.target.value })}
            rows={3}
            aria-invalid={Boolean(errors.defaultNotes)}
            placeholder="Thank you for your business."
          />
          {errors.defaultNotes ? (
            <p className="text-xs text-destructive" role="alert">
              {errors.defaultNotes}
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-primary/20 bg-primary/[0.06] p-3 text-sm">
          <div className="grid gap-1">
            <p>
              <span className="text-muted-foreground">Next invoice number:</span>{' '}
              <strong>{nextNumber}</strong>
            </p>
            <p>
              <span className="text-muted-foreground">Next estimate number:</span>{' '}
              <strong>{nextEstimateNumber}</strong>
            </p>
          </div>
          <Button type="submit" disabled={saving}>
            {saving ? 'Saving…' : 'Save defaults'}
          </Button>
        </div>
        {errors.form ? (
          <p className="text-sm text-destructive" role="alert">
            {errors.form}
          </p>
        ) : null}
      </form>
    </DashboardCard>
  );
}
