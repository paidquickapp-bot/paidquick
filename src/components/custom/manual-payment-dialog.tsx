// @polsia:user-owned — Pro owner control for recording offline settlement.
'use client';

import { LoaderCircle, ReceiptText } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { useDashboardCopy, useUiLanguage } from '@/components/custom/ui-language';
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
import { type DashboardCopy, formatDashboardMoney } from '@/lib/i18n/dashboard-copy';

type ManualPaymentMode = 'full' | 'partial';

interface ManualPaymentDialogProps {
  invoice: HostedInvoiceListItem;
  onSaved: () => void | Promise<void>;
  mode?: ManualPaymentMode;
}

function errorMessage(error: unknown): string | null {
  if (!(error instanceof Error) || !error.cause || typeof error.cause !== 'object') return null;
  const cause = error.cause as { error?: unknown };
  return typeof cause.error === 'string' ? cause.error : null;
}

function paymentMethodLabels(
  copy: DashboardCopy['manualPayment'],
): Record<OfflinePaymentMethod, string> {
  return {
    cash: copy.methodCash,
    check: copy.methodCheck,
    zelle: copy.methodZelle,
    venmo: copy.methodVenmo,
    cashApp: copy.methodCashApp,
    paypal: copy.methodPaypal,
    other: copy.methodOther,
  };
}

export function ManualPaymentDialog({
  invoice,
  onSaved,
  mode = 'partial',
}: ManualPaymentDialogProps) {
  const { language } = useUiLanguage();
  const dashboardCopy = useDashboardCopy();
  const copy = dashboardCopy.manualPayment;
  const methodLabels = paymentMethodLabels(copy);
  const money = (cents: number, currency = 'USD') =>
    formatDashboardMoney(cents, currency, language);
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
      setFormError(copy.confirmFirst);
      return;
    }
    const amountCents = isFullSettlement ? undefined : parseMoneyToCents(amount);
    if (!isFullSettlement && amountCents === null) {
      setFormError(copy.enterAmount);
      return;
    }
    const parsed = offlinePaymentRequestSchema.safeParse({
      amountCents,
      method: method || undefined,
      note: note.trim() || undefined,
      mode,
    });
    if (!parsed.success) {
      setFormError(
        !method
          ? copy.chooseMethodError
          : (parsed.error.issues[0]?.message ?? copy.chooseMethodError),
      );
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
            ? copy.alreadyPaid
            : copy.recorded(money(result.amountCents, invoice.currency)),
        );
      } else {
        const result = await apiFetch(endpoint, {
          method: 'POST',
          body: JSON.stringify(parsed.data),
          schema: offlinePaymentResponseSchema,
        });
        toast.success(copy.recorded(money(result.amountCents, invoice.currency)));
      }
      setOpen(false);
      reset();
      await onSaved();
    } catch (error) {
      setFormError(errorMessage(error) ?? copy.failed);
      toast.error(copy.notRecorded);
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
          {isFullSettlement ? copy.markPaid : copy.recordPayment}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100vh-2rem)] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isFullSettlement ? copy.markPaid : copy.recordExternal}</DialogTitle>
          <DialogDescription>
            {isFullSettlement
              ? copy.fullDescription(invoice.invoiceNumber)
              : copy.partialDescription(invoice.invoiceNumber)}{' '}
            {copy.disclaimer}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-2">
          <div className="rounded-lg border border-primary/20 bg-primary/5 p-3 text-sm">
            <dl className="grid gap-2 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">{copy.invoiceTotal}</dt>
                <dd className="font-medium">{money(invoice.totalCents, invoice.currency)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">{copy.outstandingBalance}</dt>
                <dd className="font-medium">{money(invoice.remainingCents, invoice.currency)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">{copy.paymentMethod}</dt>
                <dd className="font-medium">{method ? methodLabels[method] : copy.notSelected}</dd>
              </div>
              <div className="flex justify-between gap-4 border-t pt-2">
                <dt className="text-muted-foreground">{copy.amountRecorded}</dt>
                <dd className="font-semibold">
                  {money(
                    isFullSettlement ? invoice.remainingCents : (parseMoneyToCents(amount) ?? 0),
                    invoice.currency,
                  )}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">{copy.remainingAfter}</dt>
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
                {copy.fullBalance(invoice.currency)}
              </p>
              <output
                className="flex h-10 items-center rounded-md border border-input bg-muted px-3 font-medium"
                aria-labelledby={`offline-amount-${invoice.id}`}
              >
                {money(invoice.remainingCents, invoice.currency)}
              </output>
              <p className="text-xs text-muted-foreground">{copy.serverNote}</p>
            </div>
          ) : (
            <div className="grid gap-2">
              <Label htmlFor={`offline-amount-${invoice.id}`}>
                {copy.amount(invoice.currency)}
              </Label>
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
            <Label htmlFor={`offline-method-${invoice.id}`}>{copy.paymentMethod}</Label>
            <Select
              value={method}
              onValueChange={(value) => {
                setMethod(value as OfflinePaymentMethod);
                setFormError(null);
              }}
              disabled={saving}
            >
              <SelectTrigger id={`offline-method-${invoice.id}`} aria-invalid={Boolean(formError)}>
                <SelectValue placeholder={copy.chooseMethod} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="cash">{methodLabels.cash}</SelectItem>
                <SelectItem value="check">{methodLabels.check}</SelectItem>
                <SelectItem value="zelle">{methodLabels.zelle}</SelectItem>
                <SelectItem value="venmo">{methodLabels.venmo}</SelectItem>
                <SelectItem value="cashApp">{methodLabels.cashApp}</SelectItem>
                <SelectItem value="paypal">{methodLabels.paypal}</SelectItem>
                <SelectItem value="other">{methodLabels.other}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor={`offline-note-${invoice.id}`}>{copy.note}</Label>
            <Textarea
              id={`offline-note-${invoice.id}`}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder={copy.notePlaceholder}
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
            <span>{copy.confirmCheckbox}</span>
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
              {dashboardCopy.common.cancel}
            </Button>
          </DialogClose>
          <Button type="button" onClick={() => void save()} disabled={saving || !confirmed}>
            {saving ? <LoaderCircle className="animate-spin motion-reduce:animate-none" /> : null}
            {saving
              ? dashboardCopy.common.saving
              : isFullSettlement
                ? copy.confirmMarkPaid
                : copy.confirmRecord}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
