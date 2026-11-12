// @polsia:user-owned — Pro invoice reminder settings client island.
'use client';

import { Bell, LoaderCircle, Pause, Play, Send } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { DashboardHowToLink } from '@/components/custom/dashboard/dashboard-how-to-link';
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
import {
  type DashboardCopy,
  formatDashboardDate,
  formatDashboardMoney,
} from '@/lib/i18n/dashboard-copy';

type RemindersCopy = DashboardCopy['reminders'];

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

function timingFields(copy: RemindersCopy): Array<{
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
}> {
  return [
    {
      key: 'threeDaysBeforeEnabled',
      label: copy.timingBefore3,
      description: copy.timingBefore3Help,
    },
    { key: 'dueDateEnabled', label: copy.timingDue, description: copy.timingDueHelp },
    {
      key: 'overdueThreeDaysEnabled',
      label: copy.timingOverdue3,
      description: copy.timingOverdue3Help,
    },
    {
      key: 'overdueSevenDaysEnabled',
      label: copy.timingOverdue7,
      description: copy.timingOverdue7Help,
    },
    {
      key: 'overdueFourteenDaysEnabled',
      label: copy.timingOverdue14,
      description: copy.timingOverdue14Help,
    },
  ];
}

function reminderLabels(copy: RemindersCopy): Record<InvoiceReminderKind, string> {
  return {
    before_due_3: copy.kindBefore3,
    due: copy.timingDue,
    overdue_3: copy.timingOverdue3,
    overdue_7: copy.timingOverdue7,
    overdue_14: copy.timingOverdue14,
  };
}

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

export function InvoiceReminderSettings({ invoice }: { invoice: HostedInvoiceListItem }) {
  const { language } = useUiLanguage();
  const dashboardCopy = useDashboardCopy();
  const copy = dashboardCopy.reminders;
  // Read inside the load effect without re-running it when the language changes.
  const copyRef = useRef(copy);
  copyRef.current = copy;
  const money = (cents: number, currency: string) =>
    formatDashboardMoney(cents, currency, language);
  const dateTime = (value: string | number | Date) =>
    formatDashboardDate(value, language, { dateStyle: 'medium', timeStyle: 'short' });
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
            ? copyRef.current.signInRequired
            : status === 403
              ? copyRef.current.proRequired
              : copyRef.current.loadFailed,
        );
      })
      .finally(() => setLoading(false));
    void apiFetch(`/api/invoices/${invoice.id}/reminders/manual`, {
      schema: invoiceManualReminderPreviewSchema,
    })
      .then(setManualPreview)
      .catch(() => setManualError(copyRef.current.previewFailed));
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
      const timestamp = dateTime(result.sentAt);
      setManualNotice(copy.acceptedNotice(result.recipient, timestamp));
      toast.success(copy.acceptedToast(result.recipient));
    } catch (requestError) {
      const { message, recipient } = errorDetails(requestError);
      if (recipient) {
        const fresh = await apiFetch(`/api/invoices/${invoice.id}/reminders/manual`, {
          schema: invoiceManualReminderPreviewSchema,
        }).catch(() => null);
        if (fresh) setManualPreview(fresh);
        setManualError(copy.emailChanged);
      } else {
        setManualError(message ?? copy.requestFailed);
      }
      toast.error(copy.sendFailedToast);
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
      toast.success(copy.savedToast);
    } catch (requestError) {
      setError(statusFromError(requestError) === 403 ? copy.proRequired : copy.saveFailed);
      toast.error(copy.saveFailedToast);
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
          <Bell aria-hidden="true" /> {copy.trigger}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100vh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{copy.title}</DialogTitle>
          <DialogDescription>
            {copy.description(invoice.clientName, invoice.invoiceNumber)}
          </DialogDescription>
        </DialogHeader>
        <DashboardHowToLink guide="invoices-reminders" />

        {paid ? (
          <p className="rounded-lg border border-primary/25 bg-primary/5 p-3 text-sm">
            {copy.paidNote}
          </p>
        ) : null}
        {unsubscribedAt ? (
          <p className="rounded-lg border border-border bg-muted/40 p-3 text-sm">
            {copy.optedOut(dateTime(unsubscribedAt))}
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
            {copy.loading}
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
                <h3 className="font-medium">{copy.oneTimeTitle}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{copy.oneTimeBody}</p>
              </div>
              {manualPreview ? (
                <dl className="grid gap-2 text-sm">
                  <div>
                    <dt className="text-muted-foreground">{dashboardCopy.common.recipient}</dt>
                    <dd className="break-all font-semibold">{manualPreview.recipient}</dd>
                  </div>
                  {manualPreview.snapshotDiffers ? (
                    <p className="text-xs text-muted-foreground">
                      {copy.snapshotDiffers(manualPreview.snapshotEmail)}
                    </p>
                  ) : manualPreview.recipientSource === 'document_snapshot' ? (
                    <p className="text-xs text-muted-foreground">{copy.snapshotOnly}</p>
                  ) : null}
                  <div>
                    <dt className="text-muted-foreground">{copy.currentBalance}</dt>
                    <dd className="font-semibold">
                      {money(manualPreview.remainingCents, manualPreview.currency)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">{copy.secureLink}</dt>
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
                  {copy.loadingPreview}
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
                  ? copy.sendingReminder
                  : manualPreview?.cooldownUntil &&
                      Date.parse(manualPreview.cooldownUntil) > Date.now()
                    ? copy.coolingDown
                    : manualPreview
                      ? copy.sendTo(manualPreview.recipient)
                      : copy.send}
              </Button>
              {manualPreview?.cooldownUntil &&
              Date.parse(manualPreview.cooldownUntil) > Date.now() ? (
                <p className="text-xs text-muted-foreground">
                  {copy.cooldownNote(
                    formatDashboardDate(manualPreview.cooldownUntil, language, {
                      timeStyle: 'short',
                    }),
                  )}
                </p>
              ) : null}
              {manualPreview && manualPreview.history.length > 0 ? (
                <div className="grid gap-2 border-t pt-3">
                  <p className="text-sm font-medium">{copy.manualHistory}</p>
                  {manualPreview.history.map((entry) => (
                    <div key={entry.id} className="grid gap-1 text-xs text-muted-foreground">
                      <p className="break-all">
                        {entry.sentAt
                          ? copy.acceptedFor
                          : entry.lastError
                            ? copy.failedFor
                            : copy.attemptedFor}{' '}
                        {entry.recipient} · {dateTime(entry.sentAt ?? entry.attemptedAt)}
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
              {timingFields(copy).map((timing) => (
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
              <h3 className="text-sm font-medium">{copy.autoHistory}</h3>
              {scheduledDeliveries.some((delivery) => delivery.sentAt) ? (
                [...scheduledDeliveries]
                  .filter((delivery) => delivery.sentAt)
                  .sort(
                    (left, right) => Date.parse(right.sentAt ?? '') - Date.parse(left.sentAt ?? ''),
                  )
                  .map((delivery) => (
                    <p key={delivery.kind} className="text-xs text-muted-foreground">
                      {reminderLabels(copy)[delivery.kind]} · {dateTime(delivery.sentAt ?? '')}
                    </p>
                  ))
              ) : (
                <p className="text-xs text-muted-foreground">{copy.noAutoHistory}</p>
              )}
            </section>

            <div className="grid gap-2">
              <Label htmlFor={`${invoice.id}-subject`}>{copy.subject}</Label>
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
              <Label htmlFor={`${invoice.id}-body`}>{copy.message}</Label>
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
                {copy.placeholders(INVOICE_REMINDER_PLACEHOLDERS.join(', '))}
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
              {settings.paused ? copy.resume : copy.pauseAll}
            </Button>
          </div>
        )}

        <DialogFooter className="gap-2 sm:flex-row">
          <DialogClose asChild>
            <Button type="button" variant="ghost">
              {dashboardCopy.common.close}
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
            {copy.save}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
