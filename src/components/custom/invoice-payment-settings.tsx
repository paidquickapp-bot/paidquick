// @polsia:user-owned — Pro freelancer-owned payment destination settings island.
'use client';

import { LoaderCircle, Save } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { HowToLink } from '@/components/custom/how-to-link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { apiFetch } from '@/lib/api-client';
import {
  type PaymentInstructions,
  paymentSettingsResponseSchema,
  paymentSettingsUpdateSchema,
} from '@/lib/contracts/invoice-payments';

const initial: PaymentInstructions = {
  stripePaymentLink: null,
  paypal: null,
  venmo: null,
  cashApp: null,
  squarePaymentLink: null,
  zelle: null,
  bankTransfer: null,
  check: null,
};
const fields: Array<{
  key: keyof PaymentInstructions;
  label: string;
  hint: string;
  multiline?: boolean;
}> = [
  {
    key: 'stripePaymentLink',
    label: 'Stripe Payment Link',
    hint: 'Paste your HTTPS Payment Link.',
  },
  { key: 'paypal', label: 'PayPal', hint: 'Paste a PayPal.Me URL or write instructions.' },
  {
    key: 'cashApp',
    label: 'Cash App',
    hint: 'Paste a provider-generated link, handle, or instructions.',
  },
  { key: 'venmo', label: 'Venmo', hint: 'Paste a Venmo URL, handle, or instructions.' },
  {
    key: 'squarePaymentLink',
    label: 'Square Payment Link',
    hint: 'Paste your HTTPS Square Payment Link.',
  },
  { key: 'zelle', label: 'Zelle', hint: 'Add the handle and any instructions.' },
  {
    key: 'bankTransfer',
    label: 'Bank transfer',
    hint: 'Add account or transfer instructions.',
    multiline: true,
  },
  { key: 'check', label: 'Check', hint: 'Add mailing or payment instructions.', multiline: true },
];

export function InvoicePaymentSettings() {
  const [values, setValues] = useState<PaymentInstructions>(initial);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setValues(await apiFetch('/api/payment-settings', { schema: paymentSettingsResponseSchema }));
    } catch {
      setError('We could not load your payment destinations.');
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  async function save() {
    setSaving(true);
    setError(null);
    const parsed = paymentSettingsUpdateSchema.safeParse(values);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Check the payment destinations.');
      setSaving(false);
      return;
    }
    try {
      setValues(
        await apiFetch('/api/payment-settings', {
          method: 'PUT',
          body: JSON.stringify(parsed.data),
          schema: paymentSettingsResponseSchema,
        }),
      );
      toast.success('Payment destinations saved');
    } catch {
      setError('We could not save your payment destinations.');
      toast.error('Could not save payment destinations');
    } finally {
      setSaving(false);
    }
  }
  if (loading)
    return (
      <Card>
        <CardContent className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
          <LoaderCircle
            className="size-4 animate-spin motion-reduce:animate-none"
            aria-hidden="true"
          />
          Loading Pay Now settings…
        </CardContent>
      </Card>
    );
  return (
    <Card>
      <CardHeader>
        <CardTitle>Pay Now destinations</CardTitle>
        <CardDescription>
          Save the payment links or instructions you own. PaidQuick copies these choices only onto
          new hosted invoices and emails; clients pay through your provider, not PaidQuick.
        </CardDescription>
        <HowToLink guide="trial-setup" />
      </CardHeader>
      <CardContent className="grid gap-4">
        {error ? (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        ) : null}
        <div className="grid gap-4 sm:grid-cols-2">
          {fields.map((field) => (
            <div className="grid gap-2" key={field.key}>
              <label htmlFor={`payment-${field.key}`} className="text-sm font-medium">
                {field.label}
              </label>
              {field.multiline ? (
                <Textarea
                  id={`payment-${field.key}`}
                  value={values[field.key] ?? ''}
                  onChange={(event) =>
                    setValues((current) => ({
                      ...current,
                      [field.key]: event.target.value || null,
                    }))
                  }
                  placeholder={field.hint}
                  maxLength={500}
                  rows={3}
                />
              ) : (
                <Input
                  id={`payment-${field.key}`}
                  value={values[field.key] ?? ''}
                  onChange={(event) =>
                    setValues((current) => ({
                      ...current,
                      [field.key]: event.target.value || null,
                    }))
                  }
                  placeholder={field.hint}
                  maxLength={500}
                />
              )}
              <p className="text-xs text-muted-foreground">{field.hint}</p>
            </div>
          ))}
        </div>
        <Button type="button" className="w-fit" onClick={() => void save()} disabled={saving}>
          {saving ? (
            <LoaderCircle className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
          ) : (
            <Save aria-hidden="true" />
          )}
          {saving ? 'Saving…' : 'Save Pay Now settings'}
        </Button>
      </CardContent>
    </Card>
  );
}
