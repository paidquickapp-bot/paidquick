// @polsia:user-owned — Pro owner control for recording offline settlement.
'use client';

import { LoaderCircle, ReceiptText } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { apiFetch } from '@/lib/api-client';
import { parseMoneyToCents } from '@/lib/business/invoice';
import type { HostedInvoiceListItem } from '@/lib/contracts/hosted-invoice';
import {
  fullOfflinePaymentResponseSchema,
  type OfflinePaymentMethod,
  offlinePaymentRequestSchema,
  offlinePaymentResponseSchema,
} from '@/lib/contracts/invoice-payments';

type ManualPaymentMode = 'full' | 'partial';

interface ManualPaymentDialogProps {
  invoice: HostedInvoiceListItem;
  onSaved: () => void | Promise<void>;
  mode?: ManualPaymentMode;
}

function money(cents: number, currency = 'USD'): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(cents / 100);
}

function errorMessage(error: unknown): string | null {
  if (!(error instanceof Error) || !error.cause || typeof error.cause !== 'object') return null;
  const cause = error.cause as { error?: unknown };
  return typeof cause.error === 'string' ? cause.error : null;
}

const paymentMethodLabels: Record<OfflinePaymentMethod, string> = {
  cash: 'Cash',
  check: 'Check',
  zelle: 'Zelle',
  other: 'Other',
};

export function ManualPaymentDialog({
  invoice,
  onSaved,
  mode = 'partial',
}: ManualPaymentDialogProps) {
  const isFullSettlement = mode === 'full';
  const [open, setOpen] = useState(false);
  const [method, setMethod] = useState<OfflinePaymentMethod | ''>('');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function reset() {
    setMethod('');
    setAmount(
      (
        (isFullSettlement
          ? invoice.remainingCents
          : Math.min(
              invoice.paymentRequest?.amountCents ?? invoice.remainingCents,
              invoice.remainingCents,
            )) / 100
      ).toFixed(2),
    );
    setNote('');
    setConfirmed(false);
    setFormError(null);
    setSaving(false);
  }

  async function save() {
    if (!confirmed) {
      setFormError('Confirm that this external payment should be recorded before continuing.');
      return;
    }
    const amountCents = isFullSettlement ? undefined : parseMoneyToCents(amount);
    if (!isFullSettlement && amountCents === null) {
      setFormError('Enter an amount such as 0.50.');
      return;
    }
    const parsed = offlinePaymentRequestSchema.safeParse({
      amountCents,
      method: method || undefined,
      note: note.trim() || undefined,
      mode,
    });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? 'Choose an offline payment method.');
      return;
    }

    setFormError(null);
    setSaving(true);
    try {
      const endpoint = `/api/invoices/${encodeURIComponent(invoice.id)}/payments/offline`;
      if (isFullSettlement) {
        const result = await apiFetch(endpoint, {
          method: 'POST',
          body: JSON.stringify(parsed.data),
          schema: fullOfflinePaymentResponseSchema,
        });
        toast.success(
          result.result === 'already-paid'
            ? 'This invoice was already paid.'
            : `Recorded ${money(result.amountCents, invoice.currency)} as paid outside PaidQuick.`,
        );
      } else {
        const result = await apiFetch(endpoint, {
          method: 'POST',
          body: JSON.stringify(parsed.data),
          schema: offlinePaymentResponseSchema,
        });
        toast.success(
          `Recorded ${money(result.amountCents, invoice.currency)} as paid outside PaidQuick.`,
        );
      }
      setOpen(false);
      reset();
      await onSaved();
    } catch (error) {
      setFormError(errorMessage(error) ?? 'We could not record this payment. Please try again.');
      toast.error('Payment was not recorded.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (nextOpen) reset();
        if (!nextOpen) reset();
      }}
    >
      <DialogTrigger asChild>
        <Button
          type="button"
          size="sm"
          variant={isFullSettlement ? 'default' : 'outline'}
          disabled={invoice.remainingCents <= 0}
        >
          <ReceiptText aria-hidden="true" />
          {isFullSettlement ? 'Mark invoice paid' : 'Record payment'}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100vh-2rem)] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isFullSettlement ? 'Mark invoice paid' : 'Record external payment'}
          </DialogTitle>
          <DialogDescription>
            {isFullSettlement
              ? `Record the full outstanding balance for ${invoice.invoiceNumber}. The amount is recalculated securely when you submit.`
              : `Record a payment received for ${invoice.invoiceNumber}. The balance is recalculated securely when you submit.`}{' '}
            PaidQuick does not process, hold, or verify these funds.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-2">
          <div className="rounded-lg border border-primary/20 bg-primary/5 p-3 text-sm">
            <dl className="grid gap-2 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Invoice total</dt>
                <dd className="font-medium">{money(invoice.totalCents, invoice.currency)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Outstanding balance</dt>
                <dd className="font-medium">{money(invoice.remainingCents, invoice.currency)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Payment method</dt>
                <dd className="font-medium">
                  {method ? paymentMethodLabels[method] : 'Not selected'}
                </dd>
              </div>
              <div className="flex justify-between gap-4 border-t pt-2">
                <dt className="text-muted-foreground">Amount being recorded</dt>
                <dd className="font-semibold">
                  {money(
                    isFullSettlement ? invoice.remainingCents : (parseMoneyToCents(amount) ?? 0),
                    invoice.currency,
                  )}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Estimated remaining balance</dt>
                <dd className="font-medium">
                  {money(
                    Math.max(
                      invoice.remainingCents -
                        (isFullSettlement
                          ? invoice.remainingCents
                          : (parseMoneyToCents(amount) ?? 0)),
                      0,
                    ),
                    invoice.currency,
                  )}
                </dd>
              </div>
            </dl>
          </div>
          {isFullSettlement ? (
            <div className="grid gap-2">
              <p className="text-sm font-medium" id={`offline-amount-${invoice.id}`}>
                Full outstanding balance ({invoice.currency})
              </p>
              <output
                className="flex h-10 items-center rounded-md border border-input bg-muted px-3 font-medium"
                aria-labelledby={`offline-amount-${invoice.id}`}
              >
                {money(invoice.remainingCents, invoice.currency)}
              </output>
              <p className="text-xs text-muted-foreground">
                The server records the current balance, so a stale browser amount cannot overstate
                this payment.
              </p>
            </div>
          ) : (
            <div className="grid gap-2">
              <Label htmlFor={`offline-amount-${invoice.id}`}>Amount ({invoice.currency})</Label>
              <input
                id={`offline-amount-${invoice.id}`}
                className="h-10 rounded-md border border-input bg-background px-3"
                inputMode="decimal"
                value={amount}
                onChange={(event) => {
                  setAmount(event.target.value);
                  setFormError(null);
                }}
                disabled={saving}
              />
            </div>
          )}
          <div className="grid gap-2">
            <Label htmlFor={`offline-method-${invoice.id}`}>Payment method</Label>
            <Select
              value={method}
              onValueChange={(value) => {
                setMethod(value as OfflinePaymentMethod);
                setFormError(null);
              }}
              disabled={saving}
            >
              <SelectTrigger id={`offline-method-${invoice.id}`} aria-invalid={Boolean(formError)}>
                <SelectValue placeholder="Choose a method" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="cash">Cash</SelectItem>
                <SelectItem value="check">Check</SelectItem>
                <SelectItem value="zelle">Zelle</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor={`offline-note-${invoice.id}`}>Note (optional)</Label>
            <Textarea
              id={`offline-note-${invoice.id}`}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Check number or transfer reference"
              maxLength={500}
              disabled={saving}
            />
          </div>
          <label
            className="flex items-start gap-3 rounded-lg border border-border/70 p-3 text-sm"
            htmlFor={`offline-confirm-${invoice.id}`}
          >
            <input
              id={`offline-confirm-${invoice.id}`}
              type="checkbox"
              className="mt-0.5 size-4 accent-primary"
              checked={confirmed}
              onChange={(event) => {
                setConfirmed(event.target.checked);
                setFormError(null);
              }}
              disabled={saving}
            />
            <span>
              I confirm this payment was made outside PaidQuick. PaidQuick does not process, hold,
              or verify these funds.
            </span>
          </label>
          {formError ? (
            <p className="text-sm text-destructive" role="alert">
              {formError}
            </p>
          ) : null}
        </div>

        <DialogFooter className="gap-2 sm:flex-row">
          <DialogClose asChild>
            <Button type="button" variant="ghost" disabled={saving}>
              Cancel
            </Button>
          </DialogClose>
          <Button type="button" onClick={() => void save()} disabled={saving || !confirmed}>
            {saving ? <LoaderCircle className="animate-spin motion-reduce:animate-none" /> : null}
            {saving
              ? 'Saving…'
              : isFullSettlement
                ? 'Confirm and mark paid'
                : 'Confirm and record payment'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
