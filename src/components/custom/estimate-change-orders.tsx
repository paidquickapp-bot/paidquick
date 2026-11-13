// @polsia:user-owned — Pro change orders on an accepted estimate: list, create, send (owner UI).
'use client';

import { Check, FilePlus2, LoaderCircle, Mail, Plus, Send, Trash2, X } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { ShareLinkActions } from '@/components/custom/share-link-actions';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { apiFetch } from '@/lib/api-client';
import { parseMoneyToCents, parseQuantity } from '@/lib/business/invoice';
import { paymentMethodLabel } from '@/lib/business/payment-links';
import {
  type ChangeOrderItem,
  type ChangeOrderListResponse,
  changeOrderDepositReportResponseSchema,
  changeOrderListResponseSchema,
  changeOrderMutationResponseSchema,
  changeOrderSendResponseSchema,
} from '@/lib/contracts/change-order';

type LineInput = { key: number; description: string; quantity: string; rate: string };

const STATUS_LABEL: Record<ChangeOrderItem['status'], string> = {
  draft: 'Draft',
  sent: 'Sent',
  approved: 'Approved',
  rejected: 'Declined',
};

function money(cents: number, signed = false): string {
  const formatted = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(
    Math.abs(cents) / 100,
  );
  if (cents < 0) return `-${formatted}`;
  return signed ? `+${formatted}` : formatted;
}

/** Rate in dollars; a leading minus marks removed work (a credit). */
export function parseSignedRateToCents(value: string): number | null {
  const trimmed = value.trim();
  const negative = trimmed.startsWith('-');
  const cents = parseMoneyToCents(negative ? trimmed.slice(1) : trimmed);
  if (cents === null) return null;
  return negative ? -cents : cents;
}

function withTax(preTaxCents: number, taxRatePercent: number): number {
  return preTaxCents + Math.round((preTaxCents * taxRatePercent) / 100);
}

function apiErrorMessage(error: unknown): string {
  const cause = error instanceof Error ? error.cause : undefined;
  if (cause && typeof cause === 'object') {
    if ('error' in cause) return String(cause.error);
    if ('errors' in cause && cause.errors && typeof cause.errors === 'object') {
      const first = Object.values(cause.errors as Record<string, unknown>)[0];
      if (first) return String(first);
    }
  }
  return 'Something went wrong. Please try again.';
}

function shareMessage(item: ChangeOrderItem, data: ChangeOrderListResponse): string {
  if (item.language === 'es') {
    return `Hola ${data.clientName}, aquí está la orden de cambio ${item.number} de la cotización ${data.estimateNumber} (${money(item.changeTotalCents, true)}). Puedes revisarla y aprobarla aquí: ${item.reviewUrl}`;
  }
  return `Hi ${data.clientName}, here is change order ${item.number} for estimate ${data.estimateNumber} (${money(item.changeTotalCents, true)}). You can review and approve it here: ${item.reviewUrl}`;
}

export function EstimateChangeOrders({
  estimateId,
  estimateNumber,
  editable,
}: {
  estimateId: string;
  estimateNumber: string;
  /** Only accepted (not yet invoiced) estimates take new change orders. */
  editable: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<ChangeOrderListResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [lines, setLines] = useState<LineInput[]>([
    { key: 1, description: '', quantity: '1', rate: '' },
  ]);
  const [formError, setFormError] = useState<string | null>(null);
  const [deposit, setDeposit] = useState('');
  const nextKey = useRef(2);
  const base = `/api/estimates/${encodeURIComponent(estimateId)}/change-orders`;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(await apiFetch(base, { schema: changeOrderListResponseSchema }));
    } catch (error) {
      toast.error(apiErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [base]);

  useEffect(() => {
    if (open) void load();
  }, [open, load]);

  const parsedLines = useMemo(
    () =>
      lines.map((line) => ({
        description: line.description.trim(),
        quantity: parseQuantity(line.quantity),
        rateCents: parseSignedRateToCents(line.rate),
      })),
    [lines],
  );
  const changeSubtotalCents = parsedLines.reduce(
    (sum, line) =>
      sum +
      (line.quantity !== null && line.rateCents !== null
        ? Math.round(line.quantity * line.rateCents)
        : 0),
    0,
  );
  const taxRate = data?.taxRatePercent ?? 0;
  const previewNewTotal = data
    ? withTax(data.revisedSubtotalCents + changeSubtotalCents, taxRate)
    : 0;
  const previewChange = data ? previewNewTotal - data.revisedTotalCents : 0;

  function resetForm() {
    setReason('');
    setDeposit('');
    setLines([{ key: 1, description: '', quantity: '1', rate: '' }]);
    nextKey.current = 2;
    setFormError(null);
    setFormOpen(false);
  }

  function updateLine(key: number, field: keyof Omit<LineInput, 'key'>, value: string) {
    setLines((current) =>
      current.map((line) => (line.key === key ? { ...line, [field]: value } : line)),
    );
  }

  async function send(item: ChangeOrderItem, delivery: 'email' | 'link') {
    if (!data) return;
    setBusy(`send-${item.id}`);
    try {
      const result = await apiFetch(`${base}/${encodeURIComponent(item.id)}/send`, {
        method: 'POST',
        body: JSON.stringify(
          delivery === 'email' ? { delivery, confirmedRecipient: data.clientEmail } : { delivery },
        ),
        schema: changeOrderSendResponseSchema,
      });
      toast.success(
        result.emailed
          ? `${item.number} emailed to ${data.clientEmail}`
          : `${item.number} is ready to share`,
      );
      await load();
    } catch (error) {
      toast.error(apiErrorMessage(error));
    } finally {
      setBusy(null);
    }
  }

  async function save(then: 'draft' | 'email' | 'link') {
    const invalid = parsedLines.some(
      (line) =>
        !line.description ||
        line.quantity === null ||
        line.quantity <= 0 ||
        line.rateCents === null,
    );
    if (!reason.trim()) {
      setFormError('Say why the job changed.');
      return;
    }
    if (invalid) {
      setFormError('Each line needs a description, a quantity above 0, and a dollar amount.');
      return;
    }
    const depositCents = deposit.trim() ? parseMoneyToCents(deposit) : null;
    if (deposit.trim() && (depositCents === null || depositCents < 100)) {
      setFormError('Enter the deposit as a dollar amount of at least $1.00, or leave it empty.');
      return;
    }
    if (depositCents !== null && previewChange <= 0) {
      setFormError('A deposit can only be asked for when the change adds cost.');
      return;
    }
    if (depositCents !== null && depositCents > previewChange) {
      setFormError(`The deposit cannot be more than this change (${money(previewChange)}).`);
      return;
    }
    setFormError(null);
    setBusy('save');
    try {
      const result = await apiFetch(base, {
        method: 'POST',
        body: JSON.stringify({
          reason: reason.trim(),
          lines: parsedLines.map((line) => ({
            description: line.description,
            quantity: line.quantity,
            rateCents: line.rateCents,
          })),
          depositCents,
        }),
        schema: changeOrderMutationResponseSchema,
      });
      resetForm();
      await load();
      if (then === 'draft') toast.success(`${result.item.number} saved as a draft`);
      else await send(result.item, then);
    } catch (error) {
      setFormError(apiErrorMessage(error));
    } finally {
      setBusy((current) => (current === 'save' ? null : current));
    }
  }

  async function decideDeposit(item: ChangeOrderItem, action: 'confirm' | 'reject') {
    if (!item.depositReport) return;
    setBusy(`deposit-${item.id}`);
    try {
      await apiFetch(
        `${base}/${encodeURIComponent(item.id)}/deposit-reports/${encodeURIComponent(item.depositReport.id)}/${action}`,
        { method: 'POST', schema: changeOrderDepositReportResponseSchema },
      );
      toast.success(
        action === 'confirm'
          ? `${item.number} deposit confirmed. It will be credited on the invoice.`
          : `${item.number} deposit marked as not received`,
      );
      await load();
    } catch (error) {
      toast.error(apiErrorMessage(error));
    } finally {
      setBusy(null);
    }
  }

  async function remove(item: ChangeOrderItem) {
    setBusy(`delete-${item.id}`);
    try {
      await apiFetch(`${base}/${encodeURIComponent(item.id)}`, { method: 'DELETE' });
      toast.success(`${item.number} deleted`);
      await load();
    } catch (error) {
      toast.error(apiErrorMessage(error));
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)}>
        <FilePlus2 />
        Change orders
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Change orders · {estimateNumber}</DialogTitle>
            <DialogDescription>
              Add work and a new price to this approved estimate. Your client approves each change
              from a secure link, no account needed.
            </DialogDescription>
          </DialogHeader>

          {loading && !data ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" />
              Loading change orders…
            </div>
          ) : data ? (
            <div className="grid gap-5">
              <dl className="grid grid-cols-2 gap-3 rounded-lg border bg-muted/40 p-4 text-sm">
                <div>
                  <dt className="text-muted-foreground">Original estimate</dt>
                  <dd className="font-semibold">{money(data.originalTotalCents)}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Revised total (approved changes)</dt>
                  <dd className="font-semibold">{money(data.revisedTotalCents)}</dd>
                </div>
              </dl>

              {data.items.length === 0 ? (
                <p className="text-sm text-muted-foreground">No change orders yet.</p>
              ) : (
                <ul className="grid gap-3">
                  {data.items.map((item) => (
                    <li key={item.id} className="grid gap-2 rounded-lg border p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold">{item.number}</span>
                          <Badge
                            variant={
                              item.status === 'approved'
                                ? 'default'
                                : item.status === 'rejected'
                                  ? 'destructive'
                                  : 'secondary'
                            }
                          >
                            {STATUS_LABEL[item.status]}
                          </Badge>
                        </div>
                        <span className="font-medium">{money(item.changeTotalCents, true)}</span>
                      </div>
                      <p className="whitespace-pre-wrap text-sm text-muted-foreground">
                        {item.reason}
                      </p>
                      <ul className="text-sm">
                        {item.lines.map((line, index) => (
                          <li key={`${item.id}-${index}`} className="flex justify-between gap-3">
                            <span className="min-w-0 break-words">
                              {line.description} · {line.quantity} × {money(line.rateCents)}
                            </span>
                            <span className="shrink-0">
                              {money(Math.round(line.quantity * line.rateCents), true)}
                            </span>
                          </li>
                        ))}
                      </ul>
                      {item.depositCents ? (
                        <div className="grid gap-2 rounded-md border border-emerald-500/25 bg-emerald-500/[0.06] p-3 text-sm">
                          <p className="font-medium">
                            Deposit requested: {money(item.depositCents)}
                          </p>
                          {item.depositReport ? (
                            <>
                              <p className="text-muted-foreground">
                                {item.depositReport.status === 'confirmed'
                                  ? 'Confirmed. It is credited on the invoice when you convert this estimate.'
                                  : item.depositReport.status === 'rejected'
                                    ? 'Marked as not received.'
                                    : `Client reports paying ${money(item.depositReport.reportedAmountCents)} by ${paymentMethodLabel(item.depositReport.method)}. Check your app, then confirm.`}
                                {item.depositReport.note ? ` Note: ${item.depositReport.note}` : ''}
                              </p>
                              {item.depositReport.status === 'reported' ? (
                                <div className="flex flex-wrap gap-2">
                                  <Button
                                    type="button"
                                    size="sm"
                                    onClick={() => void decideDeposit(item, 'confirm')}
                                    disabled={busy !== null}
                                  >
                                    <Check />
                                    Confirm deposit received
                                  </Button>
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={() => void decideDeposit(item, 'reject')}
                                    disabled={busy !== null}
                                  >
                                    <X />
                                    Not received
                                  </Button>
                                </div>
                              ) : null}
                            </>
                          ) : (
                            <p className="text-muted-foreground">
                              {item.status === 'approved'
                                ? 'Approved. Waiting for the client to pay and tap “I paid”.'
                                : 'The client sees your payment options after approving.'}
                            </p>
                          )}
                        </div>
                      ) : null}
                      <div className="flex flex-wrap gap-2 pt-1">
                        {editable && (item.status === 'draft' || item.status === 'sent') ? (
                          <>
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => void send(item, 'email')}
                              disabled={busy !== null}
                            >
                              <Mail />
                              {item.status === 'sent' ? 'Email again' : 'Email client'}
                            </Button>
                            {item.status === 'draft' ? (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => void send(item, 'link')}
                                disabled={busy !== null}
                              >
                                <Send />
                                Get share link
                              </Button>
                            ) : null}
                          </>
                        ) : null}
                        {item.status === 'draft' ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => void remove(item)}
                            disabled={busy !== null}
                          >
                            <Trash2 />
                            Delete draft
                          </Button>
                        ) : null}
                        {item.status !== 'draft' ? (
                          <Button asChild type="button" size="sm" variant="ghost">
                            <Link href={item.reviewUrl} target="_blank" rel="noreferrer">
                              Client page
                            </Link>
                          </Button>
                        ) : null}
                        {item.status === 'sent' ? (
                          <ShareLinkActions
                            url={item.reviewUrl}
                            message={shareMessage(item, data)}
                          />
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              {editable && !formOpen ? (
                <Button type="button" onClick={() => setFormOpen(true)}>
                  <Plus />
                  Add change order
                </Button>
              ) : null}
              {!editable ? (
                <p className="text-sm text-muted-foreground">
                  This estimate was invoiced. Approved change orders were added to the invoice.
                </p>
              ) : null}

              {editable && formOpen ? (
                <section className="grid gap-4 rounded-lg border p-4" aria-label="New change order">
                  <label className="grid gap-1 text-sm font-medium" htmlFor="change-order-reason">
                    Why did the job change?
                    <Textarea
                      id="change-order-reason"
                      value={reason}
                      onChange={(event) => setReason(event.target.value)}
                      placeholder="Client asked to add a second bathroom fan."
                      maxLength={2000}
                      rows={2}
                    />
                  </label>
                  <div className="grid gap-3">
                    {lines.map((line, index) => (
                      <div
                        key={line.key}
                        className="grid gap-2 sm:grid-cols-[1fr_5rem_7rem_auto] sm:items-end"
                      >
                        <label
                          className="grid gap-1 text-xs font-medium"
                          htmlFor={`co-line-${line.key}-description`}
                        >
                          Description
                          <Input
                            id={`co-line-${line.key}-description`}
                            value={line.description}
                            onChange={(event) =>
                              updateLine(line.key, 'description', event.target.value)
                            }
                            maxLength={500}
                            aria-label={`Line ${index + 1} description`}
                          />
                        </label>
                        <label
                          className="grid gap-1 text-xs font-medium"
                          htmlFor={`co-line-${line.key}-quantity`}
                        >
                          Qty
                          <Input
                            id={`co-line-${line.key}-quantity`}
                            value={line.quantity}
                            inputMode="decimal"
                            onChange={(event) =>
                              updateLine(line.key, 'quantity', event.target.value)
                            }
                            aria-label={`Line ${index + 1} quantity`}
                          />
                        </label>
                        <label
                          className="grid gap-1 text-xs font-medium"
                          htmlFor={`co-line-${line.key}-rate`}
                        >
                          Rate ($)
                          <Input
                            id={`co-line-${line.key}-rate`}
                            value={line.rate}
                            inputMode="decimal"
                            placeholder="0.00"
                            onChange={(event) => updateLine(line.key, 'rate', event.target.value)}
                            aria-label={`Line ${index + 1} rate`}
                          />
                        </label>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            setLines((current) => current.filter((item) => item.key !== line.key))
                          }
                          disabled={lines.length === 1}
                          aria-label={`Remove line ${index + 1}`}
                        >
                          <Trash2 />
                        </Button>
                      </div>
                    ))}
                    <p className="text-xs text-muted-foreground">
                      Use a negative rate (for example -150) for work you are removing.
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="justify-self-start"
                      onClick={() => {
                        const key = nextKey.current;
                        nextKey.current += 1;
                        setLines((current) => [
                          ...current,
                          { key, description: '', quantity: '1', rate: '' },
                        ]);
                      }}
                      disabled={lines.length >= 50}
                    >
                      <Plus />
                      Add line
                    </Button>
                  </div>
                  <dl className="grid gap-1 rounded-lg bg-muted/40 p-3 text-sm">
                    <div className="flex justify-between">
                      <dt className="text-muted-foreground">
                        Change{taxRate > 0 ? ` (incl. ${taxRate}% tax)` : ''}
                      </dt>
                      <dd className="font-medium">{money(previewChange, true)}</dd>
                    </div>
                    <div className="flex justify-between font-semibold">
                      <dt>New job total</dt>
                      <dd>{money(previewNewTotal)}</dd>
                    </div>
                  </dl>
                  <label className="grid gap-1 text-sm font-medium" htmlFor="change-order-deposit">
                    Ask for a deposit on this change (optional, $)
                    <Input
                      id="change-order-deposit"
                      value={deposit}
                      inputMode="decimal"
                      placeholder="0.00"
                      onChange={(event) => setDeposit(event.target.value)}
                      disabled={previewChange <= 0}
                    />
                    <span className="text-xs font-normal text-muted-foreground">
                      {previewChange > 0
                        ? `Up to ${money(previewChange)}. After approving, your client sees your payment apps and taps “I paid”. You confirm it here, and it is credited on the invoice.`
                        : 'Available when the change adds cost.'}
                    </span>
                  </label>
                  {formError ? (
                    <p className="text-sm text-destructive" role="alert">
                      {formError}
                    </p>
                  ) : null}
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => void save('draft')}
                      disabled={busy !== null}
                    >
                      {busy === 'save' ? 'Saving…' : 'Save draft'}
                    </Button>
                    <Button
                      type="button"
                      onClick={() => void save('email')}
                      disabled={busy !== null}
                    >
                      <Mail />
                      Save & email client
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => void save('link')}
                      disabled={busy !== null}
                    >
                      <Send />
                      Save & get share link
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={resetForm}
                      disabled={busy !== null}
                    >
                      Cancel
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Email goes to {data.clientEmail}. The client sees the change and the new total
                    in their estimate's language.
                  </p>
                </section>
              ) : null}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
