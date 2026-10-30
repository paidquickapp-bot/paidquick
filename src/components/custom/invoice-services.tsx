// @polsia:user-owned — Pro saved invoice services management island.
'use client';

import { LoaderCircle, PackagePlus, Pencil, Plus, RefreshCw, Trash2, X } from 'lucide-react';
import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { DashboardCard } from '@/components/custom/dashboard/dashboard-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { apiFetch } from '@/lib/api-client';
import { parseMoneyToCents } from '@/lib/business/invoice';
import {
  invoiceServiceCreateSchema,
  invoiceServiceListResponseSchema,
  invoiceServiceMutationResponseSchema,
  type SavedInvoiceService,
} from '@/lib/contracts/invoice-services';

type FormState = { name: string; description: string; rate: string };
type FieldErrors = Partial<Record<keyof FormState | 'form', string>>;
const emptyForm: FormState = { name: '', description: '', rate: '' };

function apiErrors(error: unknown): FieldErrors {
  if (!(error instanceof Error) || !error.cause || typeof error.cause !== 'object') return {};
  const errors = (error.cause as { errors?: unknown }).errors;
  return errors && typeof errors === 'object' ? (errors as FieldErrors) : {};
}

function money(cents: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);
}

export function InvoiceServices() {
  const [items, setItems] = useState<SavedInvoiceService[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const response = await apiFetch('/api/invoice-services', {
        schema: invoiceServiceListResponseSchema,
      });
      setItems(response.items);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function startEdit(item: SavedInvoiceService) {
    setEditingId(item.id);
    setForm({
      name: item.name,
      description: item.description,
      rate: (item.rateCents / 100).toFixed(2),
    });
    setErrors({});
  }

  function resetForm() {
    setEditingId(null);
    setForm(emptyForm);
    setErrors({});
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrors({});
    const rateCents = parseMoneyToCents(form.rate);
    if (rateCents === null) {
      setErrors({ rate: 'Enter a non-negative amount with up to two decimals.' });
      return;
    }
    const parsed = invoiceServiceCreateSchema.safeParse({
      name: form.name,
      description: form.description,
      rateCents,
    });
    if (!parsed.success) {
      const next: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (typeof field === 'string' && !next[field as keyof FieldErrors])
          next[field as keyof FieldErrors] = issue.message;
      }
      setErrors(next);
      return;
    }
    setSaving(true);
    try {
      const response = await apiFetch(
        editingId ? `/api/invoice-services/${editingId}` : '/api/invoice-services',
        {
          method: editingId ? 'PATCH' : 'POST',
          body: JSON.stringify(parsed.data),
          schema: invoiceServiceMutationResponseSchema,
        },
      );
      setItems((current) =>
        editingId
          ? current.map((item) => (item.id === editingId ? response.item : item))
          : [response.item, ...current],
      );
      resetForm();
      toast.success(editingId ? 'Service updated' : 'Service saved');
    } catch (error) {
      setErrors({
        ...apiErrors(error),
        form: apiErrors(error).form ?? 'We could not save this service.',
      });
      toast.error('Could not save service');
    } finally {
      setSaving(false);
    }
  }

  async function remove(item: SavedInvoiceService) {
    if (!window.confirm(`Delete the saved service “${item.name}”?`)) return;
    try {
      await apiFetch(`/api/invoice-services/${item.id}`, { method: 'DELETE' });
      setItems((current) => current.filter((entry) => entry.id !== item.id));
      if (editingId === item.id) resetForm();
      toast.success('Service deleted');
    } catch {
      toast.error('Could not delete service');
    }
  }

  return (
    <DashboardCard
      title="Saved services"
      description="Reuse common line items with their default rates on your next invoice. Rates are applied in the invoice currency you choose."
      action={<PackagePlus className="size-5 text-primary" aria-hidden="true" />}
    >
      <div className="grid gap-5">
        {loading ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground" aria-live="polite">
            <LoaderCircle
              className="size-4 animate-spin motion-reduce:animate-none"
              aria-hidden="true"
            />
            Loading saved services…
          </p>
        ) : loadError ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-destructive" role="alert">
              We could not load saved services.
            </p>
            <Button type="button" variant="outline" size="sm" onClick={() => void load()}>
              <RefreshCw aria-hidden="true" />
              Try again
            </Button>
          </div>
        ) : items.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No saved services yet. Add one below or save a completed line item from the invoice
            editor.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {items.map((item) => (
              <article className="grid gap-3 rounded-xl border border-border/70 p-4" key={item.id}>
                <div className="min-w-0">
                  <h3 className="break-words font-medium">{item.name}</h3>
                  <p className="mt-1 break-words text-sm text-muted-foreground">
                    {item.description}
                  </p>
                </div>
                <p className="font-medium">{money(item.rateCents)}</p>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => startEdit(item)}>
                    <Pencil aria-hidden="true" />
                    Edit
                  </Button>
                  <Button type="button" variant="ghost" size="sm" onClick={() => void remove(item)}>
                    <Trash2 aria-hidden="true" />
                    Delete
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}
        <form
          className="grid gap-4 rounded-xl border border-primary/20 bg-primary/[0.04] p-4"
          onSubmit={(event) => void save(event)}
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="font-medium">
                {editingId ? 'Edit saved service' : 'Add a saved service'}
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Keep the label your client should see on the invoice.
              </p>
            </div>
            {editingId ? (
              <Button type="button" variant="ghost" size="sm" onClick={resetForm}>
                <X aria-hidden="true" />
                Cancel
              </Button>
            ) : null}
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="grid gap-2">
              <label htmlFor="saved-service-name" className="text-sm font-medium">
                Service name
              </label>
              <Input
                id="saved-service-name"
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                placeholder="Monthly bookkeeping"
                aria-invalid={Boolean(errors.name)}
              />
              {errors.name ? (
                <p className="text-xs text-destructive" role="alert">
                  {errors.name}
                </p>
              ) : null}
            </div>
            <div className="grid gap-2 sm:col-span-2">
              <label htmlFor="saved-service-description" className="text-sm font-medium">
                Line-item description
              </label>
              <Textarea
                id="saved-service-description"
                value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
                placeholder="Bookkeeping and monthly reporting"
                rows={1}
                aria-invalid={Boolean(errors.description)}
              />
              {errors.description ? (
                <p className="text-xs text-destructive" role="alert">
                  {errors.description}
                </p>
              ) : null}
            </div>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="grid w-full gap-2 sm:max-w-xs">
              <label htmlFor="saved-service-rate" className="text-sm font-medium">
                Default rate
              </label>
              <Input
                id="saved-service-rate"
                inputMode="decimal"
                value={form.rate}
                onChange={(event) => setForm({ ...form, rate: event.target.value })}
                placeholder="150.00"
                aria-invalid={Boolean(errors.rate)}
              />
              {errors.rate ? (
                <p className="text-xs text-destructive" role="alert">
                  {errors.rate}
                </p>
              ) : null}
            </div>
            <Button type="submit" disabled={saving}>
              <Plus aria-hidden="true" />
              {saving ? 'Saving…' : editingId ? 'Update service' : 'Save service'}
            </Button>
          </div>
          {errors.form ? (
            <p className="text-sm text-destructive" role="alert">
              {errors.form}
            </p>
          ) : null}
        </form>
      </div>
    </DashboardCard>
  );
}
