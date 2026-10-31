// @polsia:user-owned — mobile-first recurring retainer dashboard island.
'use client';

import {
  ArrowRight,
  CalendarClock,
  Check,
  CircleAlert,
  LoaderCircle,
  Pause,
  Play,
  Plus,
  Square,
  Trash2,
} from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { DocumentLanguageSelect } from '@/components/custom/document-language-select';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { apiFetch } from '@/lib/api-client';
import {
  calculateInvoiceTotals,
  type InvoiceDraft,
  type InvoiceTemplate,
} from '@/lib/business/invoice';
import { INVOICE_TEMPLATES } from '@/lib/business/invoice-templates';
import { dueDateOffset } from '@/lib/business/recurring-invoice-rules';
import type { DocumentLanguage } from '@/lib/contracts/document-language';
import {
  type PaymentInstructions,
  paymentSettingsResponseSchema,
} from '@/lib/contracts/invoice-payments';
import { type ProAccess, proStatusResponseSchema } from '@/lib/contracts/pro';
import {
  type RecurringInvoiceItem,
  recurringInvoiceCreateRequestSchema,
  recurringInvoiceListResponseSchema,
  recurringInvoiceMutationResponseSchema,
} from '@/lib/contracts/recurring-invoice';

type IntervalKind = 'weekly' | 'monthly' | 'custom';
type FormErrors = Record<string, string>;

function dateToday() {
  return new Date().toISOString().slice(0, 10);
}

function dateAfter(value: string, days: number) {
  const date = new Date(`${value}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function money(cents: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);
}

function displayDate(value: string | null) {
  if (!value) return 'Not yet';
  const date = new Date(`${value.length === 10 ? `${value}T00:00:00.000Z` : value}`);
  return Number.isNaN(date.getTime())
    ? 'Not available'
    : new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' }).format(date);
}

function initialDraft(): InvoiceDraft {
  const issueDate = dateToday();
  return {
    businessName: '',
    businessContact: '',
    businessAddress: '',
    clientName: '',
    clientContact: '',
    clientAddress: '',
    invoiceNumber: 'RET',
    issueDate,
    dueDate: dateAfter(issueDate, 14),
    taxRate: '0',
    notes: 'Recurring retainer invoice.',
    lineItems: [
      { id: 'retainer-line-1', description: 'Monthly retainer', quantity: '1', rate: '' },
    ],
  };
}

function errorFrom(error: unknown, fallback: string) {
  if (!(error instanceof Error) || !error.cause || typeof error.cause !== 'object') return fallback;
  const cause = error.cause as { error?: unknown; errors?: unknown };
  if (typeof cause.error === 'string') return cause.error;
  if (cause.errors && typeof cause.errors === 'object') {
    const first = Object.values(cause.errors as Record<string, unknown>).find(
      (value): value is string => typeof value === 'string',
    );
    return first ?? fallback;
  }
  return fallback;
}

function statusLabel(status: RecurringInvoiceItem['status']) {
  return status === 'active' ? 'Active' : status === 'paused' ? 'Paused' : 'Stopped';
}

export function RecurringInvoiceWorkspace() {
  const [access, setAccess] = useState<ProAccess | null>(null);
  const [settings, setSettings] = useState<PaymentInstructions | null>(null);
  const [items, setItems] = useState<RecurringInvoiceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<InvoiceDraft>(() => initialDraft());
  const [clientEmail, setClientEmail] = useState('');
  const [template, setTemplate] = useState<InvoiceTemplate>('classic');
  const [language, setLanguage] = useState<DocumentLanguage>('en');
  const [firstIssueDate, setFirstIssueDate] = useState(dateToday);
  const [intervalKind, setIntervalKind] = useState<IntervalKind>('monthly');
  const [customValue, setCustomValue] = useState('1');
  const [customUnit, setCustomUnit] = useState<'days' | 'weeks' | 'months'>('months');
  const [formErrors, setFormErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);
  const [actionId, setActionId] = useState<string | null>(null);
  const [stopId, setStopId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const pro = await apiFetch('/api/pro/status', { schema: proStatusResponseSchema });
      setAccess(pro);
      if (!pro.active) return;
      const [scheduleResponse, paymentResponse] = await Promise.all([
        apiFetch('/api/recurring-invoices', { schema: recurringInvoiceListResponseSchema }),
        apiFetch('/api/payment-settings', { schema: paymentSettingsResponseSchema }),
      ]);
      setItems(scheduleResponse.items);
      setSettings(paymentResponse);
    } catch (loadError) {
      setError(errorFrom(loadError, 'We could not load the retainer workspace.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const totalCents = useMemo(() => calculateInvoiceTotals(draft).totalCents, [draft]);
  const interval =
    intervalKind === 'weekly'
      ? { kind: 'weekly' as const, value: 1, unit: 'weeks' as const }
      : intervalKind === 'monthly'
        ? { kind: 'monthly' as const, value: 1, unit: 'months' as const }
        : { kind: 'custom' as const, value: Number(customValue) || 0, unit: customUnit };
  const dueOffset = (() => {
    try {
      return dueDateOffset(draft.issueDate, draft.dueDate);
    } catch {
      return null;
    }
  })();

  function updateDraft<K extends keyof InvoiceDraft>(key: K, value: InvoiceDraft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
    setFormErrors((current) => ({ ...current, [String(key)]: '' }));
  }

  function updateLine(id: string, key: 'description' | 'quantity' | 'rate', value: string) {
    setDraft((current) => ({
      ...current,
      lineItems: current.lineItems.map((line) =>
        line.id === id ? { ...line, [key]: value } : line,
      ),
    }));
  }

  function addLine() {
    setDraft((current) => ({
      ...current,
      lineItems: [
        ...current.lineItems,
        { id: `retainer-line-${Date.now()}`, description: '', quantity: '1', rate: '' },
      ],
    }));
  }

  function removeLine(id: string) {
    setDraft((current) => ({
      ...current,
      lineItems:
        current.lineItems.length > 1
          ? current.lineItems.filter((line) => line.id !== id)
          : current.lineItems,
    }));
  }

  async function createSchedule(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setFormErrors({});
    const parsed = recurringInvoiceCreateRequestSchema.safeParse({
      draft,
      template,
      clientEmail,
      firstIssueDate,
      interval,
      language,
    });
    if (!parsed.success) {
      setFormErrors(
        Object.fromEntries(
          parsed.error.issues.map((issue) => [issue.path.join('.') || 'form', issue.message]),
        ),
      );
      setSaving(false);
      return;
    }
    try {
      const result = await apiFetch('/api/recurring-invoices', {
        method: 'POST',
        body: JSON.stringify(parsed.data),
        schema: recurringInvoiceMutationResponseSchema,
      });
      setItems((current) => [result.item, ...current]);
      toast.success('Retainer schedule saved');
      setFormErrors({});
    } catch (saveError) {
      const message = errorFrom(saveError, 'We could not save this schedule.');
      setFormErrors({ form: message });
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  async function mutate(id: string, action: 'pause' | 'resume' | 'stop') {
    setActionId(id);
    try {
      const result = await apiFetch(`/api/recurring-invoices/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ action }),
        schema: recurringInvoiceMutationResponseSchema,
      });
      setItems((current) => current.map((item) => (item.id === id ? result.item : item)));
      toast.success(
        action === 'stop'
          ? 'Retainer stopped'
          : action === 'pause'
            ? 'Retainer paused'
            : 'Retainer resumed',
      );
    } catch (mutationError) {
      toast.error(errorFrom(mutationError, 'We could not update this schedule.'));
    } finally {
      setActionId(null);
      setStopId(null);
    }
  }

  if (loading)
    return (
      <div
        className="flex min-h-64 items-center justify-center text-sm text-muted-foreground"
        aria-busy="true"
      >
        <LoaderCircle
          className="mr-2 size-4 animate-spin motion-reduce:animate-none"
          aria-hidden="true"
        />
        Checking Pro access…
      </div>
    );
  if (error)
    return (
      <Card>
        <CardHeader>
          <CardTitle>Retainers unavailable</CardTitle>
          <CardDescription>{error}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button type="button" variant="outline" onClick={() => void load()}>
            Try again
          </Button>
        </CardContent>
      </Card>
    );
  if (access?.active !== true)
    return (
      <Card className="border-primary/20 shadow-lg shadow-primary/10">
        <CardHeader>
          <CardTitle>Recurring retainers are a Pro feature</CardTitle>
          <CardDescription>
            Schedule weekly, monthly, or custom hosted invoices with your own saved payment choices.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild>
            <Link href="/pro">
              Start My 7-Day Free Trial
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </CardContent>
      </Card>
    );

  const paymentReady = settings
    ? Object.values(settings).some((value) => Boolean(value?.trim()))
    : false;
  return (
    <div className="grid gap-6">
      <Card className="border-primary/15 bg-primary/[0.04]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CalendarClock className="size-5 text-primary" aria-hidden="true" />
            Before you schedule
          </CardTitle>
          <CardDescription>
            Each occurrence emails a hosted invoice. Your client pays manually through your saved
            Pay Now options; PaidQuick never charges a saved card or collects the funds.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-center">
          <div className="text-sm text-muted-foreground">
            {paymentReady ? (
              <span className="flex items-center gap-2 text-foreground">
                <Check className="size-4 text-primary" aria-hidden="true" />
                Payment choices are ready for new invoices.
              </span>
            ) : (
              <span className="flex items-center gap-2 text-destructive">
                <CircleAlert className="size-4" aria-hidden="true" />
                Save a Pay Now link or instruction before creating a schedule.
              </span>
            )}
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/payments">
              Manage Pay Now options
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Create a retainer schedule</CardTitle>
          <CardDescription>
            Dates are stored as UTC calendar dates and the platform checks due schedules daily at
            09:00 UTC.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form className="grid gap-5" onSubmit={(event) => void createSchedule(event)}>
            {formErrors.form || formErrors.paymentMethods ? (
              <p
                className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
                role="alert"
              >
                {formErrors.form ?? formErrors.paymentMethods}
              </p>
            ) : null}
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-2 text-sm font-medium" htmlFor="retainer-client-name">
                Client name
                <Input
                  id="retainer-client-name"
                  value={draft.clientName}
                  onChange={(event) => updateDraft('clientName', event.target.value)}
                  aria-invalid={Boolean(formErrors.clientName)}
                />
                {formErrors.clientName ? (
                  <span className="font-normal text-destructive">{formErrors.clientName}</span>
                ) : null}
              </label>
              <label className="grid gap-2 text-sm font-medium" htmlFor="retainer-client-email">
                Client email
                <Input
                  id="retainer-client-email"
                  type="email"
                  value={clientEmail}
                  onChange={(event) => setClientEmail(event.target.value)}
                  aria-invalid={Boolean(formErrors.clientEmail)}
                />
                {formErrors.clientEmail ? (
                  <span className="font-normal text-destructive">{formErrors.clientEmail}</span>
                ) : null}
              </label>
              <label className="grid gap-2 text-sm font-medium" htmlFor="retainer-business-name">
                Your business or name
                <Input
                  id="retainer-business-name"
                  value={draft.businessName}
                  onChange={(event) => updateDraft('businessName', event.target.value)}
                />
              </label>
              <label className="grid gap-2 text-sm font-medium" htmlFor="retainer-number-prefix">
                Invoice number prefix
                <Input
                  id="retainer-number-prefix"
                  value={draft.invoiceNumber}
                  onChange={(event) => updateDraft('invoiceNumber', event.target.value)}
                />
                <span className="font-normal text-muted-foreground">
                  Generated as {draft.invoiceNumber || 'RET'}-001, {draft.invoiceNumber || 'RET'}
                  -002…
                </span>
              </label>
              <label className="grid gap-2 text-sm font-medium" htmlFor="retainer-template">
                Invoice template
                <select
                  id="retainer-template"
                  className="h-10 rounded-md border border-input bg-background px-3 text-sm"
                  value={template}
                  onChange={(event) => setTemplate(event.target.value as InvoiceTemplate)}
                >
                  {INVOICE_TEMPLATES.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <DocumentLanguageSelect
              id="retainer-document-language"
              value={language}
              onChange={setLanguage}
            />
            <div className="grid gap-4 sm:grid-cols-3">
              <label className="grid gap-2 text-sm font-medium" htmlFor="retainer-issue-date">
                Invoice issue date
                <Input
                  id="retainer-issue-date"
                  type="date"
                  value={draft.issueDate}
                  onChange={(event) => updateDraft('issueDate', event.target.value)}
                />
              </label>
              <label className="grid gap-2 text-sm font-medium" htmlFor="retainer-due-date">
                Due date for first invoice
                <Input
                  id="retainer-due-date"
                  type="date"
                  value={draft.dueDate}
                  onChange={(event) => updateDraft('dueDate', event.target.value)}
                />
                {dueOffset === null ? (
                  <span className="font-normal text-destructive">
                    Due date cannot be before issue date.
                  </span>
                ) : (
                  <span className="font-normal text-muted-foreground">
                    Future invoices use {dueOffset} days after issue.
                  </span>
                )}
              </label>
              <label className="grid gap-2 text-sm font-medium" htmlFor="retainer-first-date">
                First scheduled send
                <Input
                  id="retainer-first-date"
                  type="date"
                  value={firstIssueDate}
                  onChange={(event) => setFirstIssueDate(event.target.value)}
                />
              </label>
            </div>
            <div className="grid gap-3">
              <p className="text-sm font-medium">Send interval</p>
              <div className="grid gap-2 sm:grid-cols-3">
                {(['weekly', 'monthly', 'custom'] as const).map((kind) => (
                  <label
                    key={kind}
                    className="flex cursor-pointer items-center gap-2 rounded-md border border-border p-3 text-sm"
                  >
                    <input
                      type="radio"
                      name="retainer-interval"
                      value={kind}
                      checked={intervalKind === kind}
                      onChange={() => setIntervalKind(kind)}
                    />
                    {kind === 'weekly' ? 'Weekly' : kind === 'monthly' ? 'Monthly' : 'Custom'}
                  </label>
                ))}
              </div>
              {intervalKind === 'custom' ? (
                <div className="grid gap-3 sm:grid-cols-[120px_1fr] sm:max-w-md">
                  <label className="grid gap-2 text-sm font-medium" htmlFor="retainer-custom-value">
                    Every N
                    <Input
                      id="retainer-custom-value"
                      type="number"
                      min="1"
                      max="365"
                      value={customValue}
                      onChange={(event) => setCustomValue(event.target.value)}
                    />
                  </label>
                  <label className="grid gap-2 text-sm font-medium" htmlFor="retainer-custom-unit">
                    Unit
                    <select
                      id="retainer-custom-unit"
                      className="h-10 rounded-md border border-input bg-background px-3 text-sm"
                      value={customUnit}
                      onChange={(event) => setCustomUnit(event.target.value as typeof customUnit)}
                    >
                      <option value="days">days</option>
                      <option value="weeks">weeks</option>
                      <option value="months">months</option>
                    </select>
                  </label>
                </div>
              ) : null}
            </div>
            <div className="grid gap-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">Retainer line items</p>
                <Button type="button" variant="outline" size="sm" onClick={addLine}>
                  <Plus aria-hidden="true" />
                  Add line
                </Button>
              </div>
              {draft.lineItems.map((line) => (
                <div
                  key={line.id}
                  className="grid gap-2 rounded-md border border-border p-3 sm:grid-cols-[1fr_100px_140px_auto] sm:items-end"
                >
                  <label
                    className="grid gap-2 text-sm font-medium"
                    htmlFor={`${line.id}-description`}
                  >
                    Description
                    <Input
                      id={`${line.id}-description`}
                      value={line.description}
                      onChange={(event) => updateLine(line.id, 'description', event.target.value)}
                    />
                  </label>
                  <label className="grid gap-2 text-sm font-medium" htmlFor={`${line.id}-quantity`}>
                    Qty
                    <Input
                      id={`${line.id}-quantity`}
                      value={line.quantity}
                      onChange={(event) => updateLine(line.id, 'quantity', event.target.value)}
                    />
                  </label>
                  <label className="grid gap-2 text-sm font-medium" htmlFor={`${line.id}-rate`}>
                    Rate
                    <Input
                      id={`${line.id}-rate`}
                      inputMode="decimal"
                      placeholder="0.00"
                      value={line.rate}
                      onChange={(event) => updateLine(line.id, 'rate', event.target.value)}
                    />
                  </label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove ${line.description || 'line item'}`}
                    onClick={() => removeLine(line.id)}
                    disabled={draft.lineItems.length <= 1}
                  >
                    <Trash2 aria-hidden="true" />
                  </Button>
                </div>
              ))}
            </div>
            <div className="grid gap-2 rounded-md bg-muted/50 p-4 text-sm">
              <p>
                <span className="font-medium">Summary:</span> {draft.clientName || 'Your client'} ·{' '}
                {money(totalCents)} ·{' '}
                {intervalKind === 'custom'
                  ? `Every ${customValue || 'N'} ${customUnit}`
                  : intervalKind === 'weekly'
                    ? 'Weekly'
                    : 'Monthly'}
              </p>
              <p className="text-muted-foreground">
                First send {displayDate(firstIssueDate)} · due{' '}
                {dueOffset === null ? 'invalid date' : `${dueOffset} days after each issue`}. The
                hosted invoice will include the saved payment choices above.
              </p>
            </div>
            <Button type="submit" disabled={saving || !paymentReady}>
              {saving ? (
                <>
                  <LoaderCircle
                    className="animate-spin motion-reduce:animate-none"
                    aria-hidden="true"
                  />
                  Saving schedule…
                </>
              ) : (
                'Save retainer schedule'
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      <section className="grid gap-4" aria-labelledby="saved-retainers">
        <div>
          <h2 id="saved-retainers" className="text-2xl font-semibold tracking-tight">
            Your schedules
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Pause stops future sends temporarily. Stop is permanent but keeps delivery history.
          </p>
        </div>
        {items.length === 0 ? (
          <Card>
            <CardContent className="py-10 text-center text-sm text-muted-foreground">
              No retainer schedules yet.
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {items.map((item) => (
              <Card
                key={item.id}
                className={item.status === 'stopped' ? 'border-border/60 opacity-80' : undefined}
              >
                <CardHeader className="gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <CardTitle className="text-lg">{item.clientName}</CardTitle>
                      <span className="rounded-full border px-2 py-0.5 text-xs font-medium">
                        {statusLabel(item.status)}
                      </span>
                    </div>
                    <CardDescription>
                      {item.clientEmail} · {money(item.amountCents)} · {item.interval}
                    </CardDescription>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {item.status === 'active' ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={actionId === item.id}
                        onClick={() => void mutate(item.id, 'pause')}
                      >
                        <Pause aria-hidden="true" />
                        Pause
                      </Button>
                    ) : item.status === 'paused' ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={actionId === item.id}
                        onClick={() => void mutate(item.id, 'resume')}
                      >
                        <Play aria-hidden="true" />
                        Resume
                      </Button>
                    ) : null}
                    {item.status !== 'stopped' ? (
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        disabled={actionId === item.id}
                        onClick={() => setStopId(item.id)}
                      >
                        <Square aria-hidden="true" />
                        Stop
                      </Button>
                    ) : null}
                  </div>
                </CardHeader>
                <CardContent className="grid gap-4 text-sm sm:grid-cols-3">
                  <div>
                    <p className="text-muted-foreground">Next send</p>
                    <p className="font-medium">
                      {item.nextIssueDate ? displayDate(item.nextIssueDate) : 'Paused or stopped'}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Last sent</p>
                    <p className="font-medium">{displayDate(item.lastSentAt)}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Recent invoices</p>
                    <div className="grid gap-1">
                      {item.deliveries.length === 0 ? (
                        <span className="text-muted-foreground">None yet</span>
                      ) : (
                        item.deliveries.map((delivery) =>
                          delivery.hostedUrl ? (
                            <a
                              key={delivery.id}
                              href={delivery.hostedUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-primary underline underline-offset-2"
                            >
                              {delivery.invoiceNumber ?? 'Hosted invoice'} ·{' '}
                              {displayDate(delivery.scheduledIssueDate)}
                            </a>
                          ) : (
                            <span key={delivery.id} className="text-muted-foreground">
                              {delivery.invoiceNumber ?? 'Pending'} ·{' '}
                              {displayDate(delivery.scheduledIssueDate)}
                            </span>
                          ),
                        )
                      )}
                    </div>
                  </div>
                  {item.lastError ? (
                    <p className="sm:col-span-3 rounded-md border border-destructive/25 bg-destructive/5 p-3 text-destructive">
                      <strong>Delivery needs attention:</strong> {item.lastError}
                    </p>
                  ) : null}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
      <Dialog
        open={stopId !== null}
        onOpenChange={(open) => {
          if (!open) setStopId(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Stop this retainer schedule?</DialogTitle>
            <DialogDescription>
              Stopping is permanent. No future invoices will be sent, but the schedule and its
              hosted invoice history remain available.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="ghost">
                Keep schedule
              </Button>
            </DialogClose>
            <Button
              type="button"
              variant="destructive"
              disabled={actionId !== null}
              onClick={() => {
                if (stopId) void mutate(stopId, 'stop');
              }}
            >
              Stop schedule
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
