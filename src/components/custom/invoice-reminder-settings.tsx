// @polsia:user-owned — Pro invoice reminder settings client island.
'use client';

import { Bell, LoaderCircle, Pause, Play, Send } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { HowToLink } from '@/components/custom/how-to-link';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { apiFetch } from '@/lib/api-client';
import type { HostedInvoiceListItem } from '@/lib/contracts/hosted-invoice';
import {
  type InvoiceManualReminderPreview,
  invoiceManualReminderPreviewSchema,
  invoiceManualReminderResponseSchema,
} from '@/lib/contracts/invoice-manual-reminder';
import {
  INVOICE_REMINDER_PLACEHOLDERS,
  type InvoiceReminderDelivery,
  type InvoiceReminderKind,
  type InvoiceReminderSettingsPayload,
  invoiceReminderSettingsPayloadSchema,
  invoiceReminderSettingsResponseSchema,
} from '@/lib/contracts/invoice-reminders';

const defaultPayload: InvoiceReminderSettingsPayload = {
  paused: false,
  threeDaysBeforeEnabled: true,
  dueDateEnabled: true,
  overdueThreeDaysEnabled: true,
  overdueSevenDaysEnabled: true,
  overdueFourteenDaysEnabled: true,
  subjectTemplate: 'Reminder: invoice {{invoiceNumber}} is due {{dueDate}}',
  bodyTemplate:
    'This is a friendly reminder about invoice {{invoiceNumber}} for {{amount}}, due {{dueDate}}.',
};

const timingFields: Array<{
  key: keyof Pick<
    InvoiceReminderSettingsPayload,
    | 'threeDaysBeforeEnabled'
    | 'dueDateEnabled'
    | 'overdueThreeDaysEnabled'
    | 'overdueSevenDaysEnabled'
    | 'overdueFourteenDaysEnabled'
  >;
  label: string;
  description: string;
}> = [
  {
    key: 'threeDaysBeforeEnabled',
    label: '3 days before the due date',
    description: 'A gentle heads-up before payment is due.',
  },
  {
    key: 'dueDateEnabled',
    label: 'On the due date',
    description: 'A reminder on the invoice due date.',
  },
  {
    key: 'overdueThreeDaysEnabled',
    label: '3 days overdue',
    description: 'A follow-up after the invoice passes its due date.',
  },
  {
    key: 'overdueSevenDaysEnabled',
    label: '7 days overdue',
    description: 'A second follow-up for an outstanding balance.',
  },
  {
    key: 'overdueFourteenDaysEnabled',
    label: '14 days overdue',
    description: 'A final scheduled follow-up for the current reminder series.',
  },
];

const reminderLabels: Record<InvoiceReminderKind, string> = {
  before_due_3: '3 days before due date',
  due: 'On the due date',
  overdue_3: '3 days overdue',
  overdue_7: '7 days overdue',
  overdue_14: '14 days overdue',
};

function statusFromError(error: unknown): number | null {
  if (!(error instanceof Error)) return null;
  const match = /failed \((\d{3})\)/.exec(error.message);
  return match ? Number(match[1]) : null;
}

function errorDetails(error: unknown): { message: string | null; recipient: string | null } {
  if (!(error instanceof Error) || !error.cause || typeof error.cause !== 'object') {
    return { message: null, recipient: null };
  }
  const cause = error.cause as { error?: unknown; recipient?: unknown };
  return {
    message: typeof cause.error === 'string' ? cause.error : null,
    recipient: typeof cause.recipient === 'string' ? cause.recipient : null,
  };
}

function money(cents: number, currency: string): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(cents / 100);
}

export function InvoiceReminderSettings({ invoice }: { invoice: HostedInvoiceListItem }) {
  const [open, setOpen] = useState(false);
  const [settings, setSettings] = useState<InvoiceReminderSettingsPayload>(defaultPayload);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [scheduledDeliveries, setScheduledDeliveries] = useState<InvoiceReminderDelivery[]>([]);
  const [unsubscribedAt, setUnsubscribedAt] = useState<string | null>(null);
  const [manualPreview, setManualPreview] = useState<InvoiceManualReminderPreview | null>(null);
  const [manualError, setManualError] = useState<string | null>(null);
  const [manualSending, setManualSending] = useState(false);
  const [manualNotice, setManualNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    setError(null);
    setFieldErrors({});
    setManualPreview(null);
    setManualError(null);
    setManualNotice(null);
    void apiFetch(`/api/invoices/${invoice.id}/reminders`, {
      schema: invoiceReminderSettingsResponseSchema,
    })
      .then((response) => {
        setSettings({
          paused: response.paused,
          threeDaysBeforeEnabled: response.threeDaysBeforeEnabled,
          dueDateEnabled: response.dueDateEnabled,
          overdueThreeDaysEnabled: response.overdueThreeDaysEnabled,
          overdueSevenDaysEnabled: response.overdueSevenDaysEnabled,
          overdueFourteenDaysEnabled: response.overdueFourteenDaysEnabled,
          subjectTemplate: response.subjectTemplate,
          bodyTemplate: response.bodyTemplate,
        });
        setScheduledDeliveries(response.deliveries);
        setUnsubscribedAt(response.unsubscribedAt);
      })
      .catch((requestError: unknown) => {
        const status = statusFromError(requestError);
        setError(
          status === 401
            ? 'Sign in to manage invoice reminders.'
            : status === 403
              ? 'Active PaidQuick Pro access is required.'
              : 'We could not load reminder settings.',
        );
      })
      .finally(() => setLoading(false));
    void apiFetch(`/api/invoices/${invoice.id}/reminders/manual`, {
      schema: invoiceManualReminderPreviewSchema,
    })
      .then(setManualPreview)
      .catch(() => setManualError('We could not load the current recipient and balance.'));
  }, [invoice.id, open]);

  async function sendManualReminder() {
    if (!manualPreview || manualSending) return;
    setManualSending(true);
    setManualError(null);
    setManualNotice(null);
    try {
      const result = await apiFetch(`/api/invoices/${invoice.id}/reminders/manual`, {
        method: 'POST',
        body: JSON.stringify({ confirmedRecipient: manualPreview.recipient }),
        schema: invoiceManualReminderResponseSchema,
      });
      const refreshed = await apiFetch(`/api/invoices/${invoice.id}/reminders/manual`, {
        schema: invoiceManualReminderPreviewSchema,
      }).catch(() => null);
      if (refreshed) setManualPreview(refreshed);
      const timestamp = new Intl.DateTimeFormat('en-US', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(result.sentAt));
      setManualNotice(`Reminder accepted for delivery to ${result.recipient} at ${timestamp}.`);
      toast.success(`Reminder accepted for ${result.recipient}`);
    } catch (requestError) {
      const { message, recipient } = errorDetails(requestError);
      if (recipient) {
        const fresh = await apiFetch(`/api/invoices/${invoice.id}/reminders/manual`, {
          schema: invoiceManualReminderPreviewSchema,
        }).catch(() => null);
        if (fresh) setManualPreview(fresh);
        setManualError(
          'The saved email changed. Review the updated recipient before trying again.',
        );
      } else {
        setManualError(
          message ?? 'The reminder request failed. Check reminder history before retrying.',
        );
      }
      toast.error('Could not send the invoice reminder.');
      const fresh = await apiFetch(`/api/invoices/${invoice.id}/reminders/manual`, {
        schema: invoiceManualReminderPreviewSchema,
      }).catch(() => null);
      if (fresh) setManualPreview(fresh);
    } finally {
      setManualSending(false);
    }
  }

  function updateSetting<K extends keyof InvoiceReminderSettingsPayload>(
    key: K,
    value: InvoiceReminderSettingsPayload[K],
  ) {
    setSettings((current) => ({ ...current, [key]: value }));
    setFieldErrors((current) => ({ ...current, [key]: '' }));
  }

  async function save() {
    const parsed = invoiceReminderSettingsPayloadSchema.safeParse(settings);
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path.join('.') || 'form';
        if (!nextErrors[field]) nextErrors[field] = issue.message;
      }
      setFieldErrors(nextErrors);
      return;
    }
    setSaving(true);
    setError(null);
    setFieldErrors({});
    try {
      const response = await apiFetch(`/api/invoices/${invoice.id}/reminders`, {
        method: 'PUT',
        body: JSON.stringify(parsed.data),
        schema: invoiceReminderSettingsResponseSchema,
      });
      setSettings({
        paused: response.paused,
        threeDaysBeforeEnabled: response.threeDaysBeforeEnabled,
        dueDateEnabled: response.dueDateEnabled,
        overdueThreeDaysEnabled: response.overdueThreeDaysEnabled,
        overdueSevenDaysEnabled: response.overdueSevenDaysEnabled,
        overdueFourteenDaysEnabled: response.overdueFourteenDaysEnabled,
        subjectTemplate: response.subjectTemplate,
        bodyTemplate: response.bodyTemplate,
      });
      setScheduledDeliveries(response.deliveries);
      setUnsubscribedAt(response.unsubscribedAt);
      toast.success('Reminder settings saved.');
    } catch (requestError) {
      setError(
        statusFromError(requestError) === 403
          ? 'Active PaidQuick Pro access is required.'
          : 'We could not save these settings.',
      );
      toast.error('Could not save reminder settings.');
    } finally {
      setSaving(false);
    }
  }

  const paid = invoice.status === 'paid';
  const disabled = loading || saving || paid || Boolean(error);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="sm">
          <Bell aria-hidden="true" /> Reminders
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100vh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Invoice reminders</DialogTitle>
          <DialogDescription>
            Choose when PaidQuick follows up with {invoice.clientName} about {invoice.invoiceNumber}
            .
          </DialogDescription>
        </DialogHeader>
        <HowToLink guide="invoices-reminders" />

        {paid ? (
          <p className="rounded-lg border border-primary/25 bg-primary/5 p-3 text-sm">
            This invoice is paid, so future reminders are stopped automatically. Historical delivery
            details remain available here.
          </p>
        ) : null}
        {unsubscribedAt ? (
          <p className="rounded-lg border border-border bg-muted/40 p-3 text-sm">
            The customer opted out of automatic reminders on{' '}
            {new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' }).format(
              new Date(unsubscribedAt),
            )}
            .
          </p>
        ) : null}
        {loading ? (
          <p
            className="flex items-center gap-2 py-6 text-sm text-muted-foreground"
            aria-live="polite"
          >
            <LoaderCircle
              className="size-4 animate-spin motion-reduce:animate-none"
              aria-hidden="true"
            />
            Loading reminder settings…
          </p>
        ) : (
          <div className="grid gap-5 py-2">
            {error ? (
              <p className="text-sm text-destructive" role="alert">
                {error}
              </p>
            ) : null}
            <section className="grid gap-3 rounded-xl border border-primary/25 bg-primary/5 p-4">
              <div>
                <h3 className="font-medium">Send a one-time reminder</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  The recipient, amount, and hosted payment link are refreshed before each send.
                </p>
              </div>
              {manualPreview ? (
                <dl className="grid gap-2 text-sm">
                  <div>
                    <dt className="text-muted-foreground">Recipient</dt>
                    <dd className="break-all font-semibold">{manualPreview.recipient}</dd>
                  </div>
                  {manualPreview.snapshotDiffers ? (
                    <p className="text-xs text-muted-foreground">
                      This older invoice stored {manualPreview.snapshotEmail}. The reminder will use
                      the current saved client email shown above.
                    </p>
                  ) : manualPreview.recipientSource === 'document_snapshot' ? (
                    <p className="text-xs text-muted-foreground">
                      No matching saved client was found. This older invoice will use its saved
                      recipient snapshot.
                    </p>
                  ) : null}
                  <div>
                    <dt className="text-muted-foreground">Current remaining balance</dt>
                    <dd className="font-semibold">
                      {money(manualPreview.remainingCents, manualPreview.currency)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Secure hosted payment link</dt>
                    <dd className="break-all">
                      <a
                        href={manualPreview.hostedUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="underline underline-offset-4"
                      >
                        {manualPreview.hostedUrl}
                      </a>
                    </dd>
                  </div>
                </dl>
              ) : (
                <p className="text-sm text-muted-foreground" aria-live="polite">
                  Loading the current recipient and balance…
                </p>
              )}
              {manualError ? (
                <p className="text-sm text-destructive" role="alert">
                  {manualError}
                </p>
              ) : null}
              {manualNotice ? (
                <output className="text-sm text-primary" aria-live="polite">
                  {manualNotice}
                </output>
              ) : null}
              <Button
                type="button"
                className="h-auto w-full max-w-full whitespace-normal break-all text-center sm:w-auto"
                onClick={() => void sendManualReminder()}
                disabled={
                  !manualPreview ||
                  manualPreview.remainingCents <= 0 ||
                  manualSending ||
                  Boolean(
                    manualPreview.cooldownUntil &&
                      Date.parse(manualPreview.cooldownUntil) > Date.now(),
                  )
                }
              >
                {manualSending ? (
                  <LoaderCircle
                    className="animate-spin motion-reduce:animate-none"
                    aria-hidden="true"
                  />
                ) : (
                  <Send aria-hidden="true" />
                )}
                {manualSending
                  ? 'Sending reminder…'
                  : manualPreview?.cooldownUntil &&
                      Date.parse(manualPreview.cooldownUntil) > Date.now()
                    ? 'Reminder cooling down'
                    : manualPreview
                      ? `Send reminder to ${manualPreview.recipient}`
                      : 'Send reminder'}
              </Button>
              {manualPreview?.cooldownUntil &&
              Date.parse(manualPreview.cooldownUntil) > Date.now() ? (
                <p className="text-xs text-muted-foreground">
                  A recent attempt is protected by a server cooldown. Try again after{' '}
                  {new Intl.DateTimeFormat('en-US', { timeStyle: 'short' }).format(
                    new Date(manualPreview.cooldownUntil),
                  )}
                  .
                </p>
              ) : null}
              {manualPreview && manualPreview.history.length > 0 ? (
                <div className="grid gap-2 border-t pt-3">
                  <p className="text-sm font-medium">Manual reminder history</p>
                  {manualPreview.history.map((entry) => (
                    <div key={entry.id} className="grid gap-1 text-xs text-muted-foreground">
                      <p className="break-all">
                        {entry.sentAt
                          ? 'Accepted for delivery to'
                          : entry.lastError
                            ? 'Failed for'
                            : 'Attempted for'}{' '}
                        {entry.recipient} ·{' '}
                        {new Intl.DateTimeFormat('en-US', {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        }).format(new Date(entry.sentAt ?? entry.attemptedAt))}
                      </p>
                      {entry.lastError ? (
                        <output className="break-words text-destructive">{entry.lastError}</output>
                      ) : null}
                    </div>
                  ))}
                </div>
              ) : null}
            </section>
            <div className="grid gap-3">
              {timingFields.map((timing) => (
                <div
                  className="flex items-start justify-between gap-4 rounded-lg border p-3"
                  key={timing.key}
                >
                  <div>
                    <Label htmlFor={`${invoice.id}-${timing.key}`}>{timing.label}</Label>
                    <p className="mt-1 text-xs text-muted-foreground">{timing.description}</p>
                  </div>
                  <Switch
                    id={`${invoice.id}-${timing.key}`}
                    checked={settings[timing.key]}
                    onCheckedChange={(checked) => updateSetting(timing.key, checked)}
                    disabled={disabled}
                    aria-label={timing.label}
                  />
                </div>
              ))}
            </div>
            <section className="grid gap-2 rounded-lg border p-3">
              <h3 className="text-sm font-medium">Automatic reminder history</h3>
              {scheduledDeliveries.some((delivery) => delivery.sentAt) ? (
                [...scheduledDeliveries]
                  .filter((delivery) => delivery.sentAt)
                  .sort(
                    (left, right) => Date.parse(right.sentAt ?? '') - Date.parse(left.sentAt ?? ''),
                  )
                  .map((delivery) => (
                    <p key={delivery.kind} className="text-xs text-muted-foreground">
                      {reminderLabels[delivery.kind]} ·{' '}
                      {new Intl.DateTimeFormat('en-US', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      }).format(new Date(delivery.sentAt ?? ''))}
                    </p>
                  ))
              ) : (
                <p className="text-xs text-muted-foreground">
                  No scheduled reminders have been sent for this invoice yet.
                </p>
              )}
            </section>

            <div className="grid gap-2">
              <Label htmlFor={`${invoice.id}-subject`}>Shared subject</Label>
              <Input
                id={`${invoice.id}-subject`}
                value={settings.subjectTemplate}
                onChange={(event) => updateSetting('subjectTemplate', event.target.value)}
                disabled={disabled}
                aria-invalid={Boolean(fieldErrors.subjectTemplate)}
              />
              {fieldErrors.subjectTemplate ? (
                <p className="text-sm text-destructive">{fieldErrors.subjectTemplate}</p>
              ) : null}
            </div>

            <div className="grid gap-2">
              <Label htmlFor={`${invoice.id}-body`}>Shared message</Label>
              <Textarea
                id={`${invoice.id}-body`}
                rows={5}
                value={settings.bodyTemplate}
                onChange={(event) => updateSetting('bodyTemplate', event.target.value)}
                disabled={disabled}
                aria-invalid={Boolean(fieldErrors.bodyTemplate)}
              />
              {fieldErrors.bodyTemplate ? (
                <p className="text-sm text-destructive">{fieldErrors.bodyTemplate}</p>
              ) : null}
              <p className="text-xs text-muted-foreground">
                Supported placeholders: {INVOICE_REMINDER_PLACEHOLDERS.join(', ')}
              </p>
            </div>

            <Button
              type="button"
              variant={settings.paused ? 'outline' : 'secondary'}
              className="w-full justify-center"
              onClick={() => updateSetting('paused', !settings.paused)}
              disabled={paid || loading || saving}
            >
              {settings.paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
              {settings.paused ? 'Resume reminders' : 'Pause all reminders'}
            </Button>
          </div>
        )}

        <DialogFooter className="gap-2 sm:flex-row">
          <DialogClose asChild>
            <Button type="button" variant="ghost">
              Close
            </Button>
          </DialogClose>
          <Button
            type="button"
            onClick={() => void save()}
            disabled={disabled || Boolean(error && loading)}
          >
            {saving ? (
              <LoaderCircle
                className="animate-spin motion-reduce:animate-none"
                aria-hidden="true"
              />
            ) : null}
            Save settings
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
