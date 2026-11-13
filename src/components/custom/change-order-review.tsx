// @polsia:user-owned — public account-free change order review and decision island (EN/ES).
'use client';

import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  FilePlus2,
  LoaderCircle,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { apiFetch } from '@/lib/api-client';
import { formatCustomerDisplayDate } from '@/lib/business/document-language';
import { parseMoneyToCents } from '@/lib/business/invoice';
import {
  type ChangeOrderPublicResponse,
  changeOrderDecisionResponseSchema,
  changeOrderDepositReportResponseSchema,
  changeOrderPublicResponseSchema,
} from '@/lib/contracts/change-order';
import type { DocumentLanguage } from '@/lib/contracts/document-language';

const COPY = {
  en: {
    loading: 'Loading change order…',
    unavailable: 'Change order unavailable',
    unavailableBody: 'This change order is unavailable or the link is incorrect.',
    kicker: 'Change order',
    context: (sender: string, estimate: string) =>
      `${sender} is proposing a change to approved estimate ${estimate}.`,
    from: 'From',
    preparedFor: 'Prepared for',
    why: 'Why the job changed',
    changes: 'Changes',
    removed: 'Removed',
    originalTotal: (estimate: string) => `Original estimate ${estimate}`,
    previousTotal: 'Current agreed total',
    change: 'This change',
    newTotal: 'New job total',
    taxNote: (rate: number) => `Amounts include ${rate}% tax, as on the original estimate.`,
    review: 'Your decision',
    plain: (sender: string) =>
      `Approving adds this work and price to your agreement with ${sender}. No account is needed.`,
    approve: 'Approve change',
    approving: 'Approving…',
    reject: 'Decline',
    rejecting: 'Declining…',
    approved: 'You approved this change order',
    rejected: 'You declined this change order',
    closed: 'This change order is no longer open. Contact the business directly.',
    recorded: 'Decision recorded',
    approveSuccess: 'Change order approved',
    rejectSuccess: 'Change order declined',
    error: 'We could not save your decision. Please try again.',
    depositAfterApproval: 'Deposit for this change (due after you approve)',
    depositKicker: 'Pay directly to the business',
    depositHeading: (amount: string) => `Deposit for this change: ${amount}`,
    depositDisclosure:
      'You pay the business directly with one of the options below. PaidQuick never holds or processes your money.',
    open: 'Open',
    iPaid: 'I paid the deposit',
    reportInstructions:
      'After paying, tell the business here so they can confirm it. It is credited on your final invoice.',
    amountUsd: 'Amount (USD)',
    method: 'Paid with',
    noteOptional: 'Note (optional)',
    notePlaceholder: 'Confirmation number or anything the business should know',
    report: 'Send payment report',
    reporting: 'Sending…',
    depositReported: 'Payment reported. The business will confirm it.',
    depositConfirmed: 'Deposit confirmed by the business',
    depositRejected: 'The business has not received this payment. Please contact them.',
    via: 'via',
    noDestination:
      'The business has not added payment options yet. Contact them to pay the deposit.',
    invoiced: 'This job was invoiced. Pay the deposit amount on your invoice instead.',
    reportSuccess: 'Payment report sent',
    amountError: 'Enter the amount you paid in dollars.',
  },
  es: {
    loading: 'Cargando orden de cambio…',
    unavailable: 'Orden de cambio no disponible',
    unavailableBody: 'Esta orden de cambio no está disponible o el enlace es incorrecto.',
    kicker: 'Orden de cambio',
    context: (sender: string, estimate: string) =>
      `${sender} propone un cambio a la cotización aprobada ${estimate}.`,
    from: 'De',
    preparedFor: 'Preparada para',
    why: 'Por qué cambió el trabajo',
    changes: 'Cambios',
    removed: 'Se quita',
    originalTotal: (estimate: string) => `Cotización original ${estimate}`,
    previousTotal: 'Total acordado actual',
    change: 'Este cambio',
    newTotal: 'Nuevo total del trabajo',
    taxNote: (rate: number) =>
      `Los montos incluyen ${rate}% de impuesto, como en la cotización original.`,
    review: 'Su decisión',
    plain: (sender: string) =>
      `Al aprobar, este trabajo y su precio se agregan a su acuerdo con ${sender}. No necesita crear una cuenta.`,
    approve: 'Aprobar cambio',
    approving: 'Aprobando…',
    reject: 'Rechazar',
    rejecting: 'Rechazando…',
    approved: 'Usted aprobó esta orden de cambio',
    rejected: 'Usted rechazó esta orden de cambio',
    closed: 'Esta orden de cambio ya no está abierta. Comuníquese directamente con el negocio.',
    recorded: 'Decisión registrada',
    approveSuccess: 'Orden de cambio aprobada',
    rejectSuccess: 'Orden de cambio rechazada',
    error: 'No se pudo guardar su decisión. Inténtelo de nuevo.',
    depositAfterApproval: 'Anticipo por este cambio (se paga después de aprobar)',
    depositKicker: 'Pague directamente al negocio',
    depositHeading: (amount: string) => `Anticipo por este cambio: ${amount}`,
    depositDisclosure:
      'Usted paga directamente al negocio con una de las opciones de abajo. PaidQuick nunca guarda ni procesa su dinero.',
    open: 'Abrir',
    iPaid: 'Ya pagué el anticipo',
    reportInstructions:
      'Después de pagar, avísele al negocio aquí para que lo confirme. Se descuenta de su factura final.',
    amountUsd: 'Monto (USD)',
    method: 'Pagué con',
    noteOptional: 'Nota (opcional)',
    notePlaceholder: 'Número de confirmación o algo que el negocio deba saber',
    report: 'Enviar aviso de pago',
    reporting: 'Enviando…',
    depositReported: 'Pago avisado. El negocio lo confirmará.',
    depositConfirmed: 'El negocio confirmó el anticipo',
    depositRejected: 'El negocio no ha recibido este pago. Comuníquese con ellos.',
    via: 'por',
    noDestination:
      'El negocio todavía no agregó opciones de pago. Comuníquese con ellos para pagar el anticipo.',
    invoiced: 'Este trabajo ya se facturó. Pague el monto del anticipo en su factura.',
    reportSuccess: 'Aviso de pago enviado',
    amountError: 'Escriba en dólares el monto que pagó.',
  },
} as const;

function money(cents: number, signed = false): string {
  const formatted = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(
    Math.abs(cents) / 100,
  );
  if (cents < 0) return `-${formatted}`;
  return signed ? `+${formatted}` : formatted;
}

function dateLabel(value: string | null, language: DocumentLanguage): string {
  if (!value) return '—';
  if (language === 'es') return formatCustomerDisplayDate(value.slice(0, 10), 'es');
  return new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' }).format(new Date(value));
}

function apiErrorMessage(error: unknown, fallback: string): string {
  const cause = error instanceof Error ? error.cause : undefined;
  if (cause && typeof cause === 'object' && 'error' in cause) return String(cause.error);
  return fallback;
}

export function ChangeOrderReview({ token }: { token: string }) {
  const [order, setOrder] = useState<ChangeOrderPublicResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState<'approve' | 'reject' | null>(null);
  const [reportMethod, setReportMethod] = useState('');
  const [reportAmount, setReportAmount] = useState('');
  const [reportNote, setReportNote] = useState('');
  const [reportBusy, setReportBusy] = useState(false);
  const language = order?.language ?? 'en';
  const copy = COPY[language];

  const load = useCallback(async () => {
    const result = await apiFetch(`/api/change-order-links/${encodeURIComponent(token)}`, {
      schema: changeOrderPublicResponseSchema,
    });
    setOrder(result);
    setReportMethod((current) => current || result.depositPayment.methods[0]?.key || '');
    setReportAmount(
      (current) => current || (result.depositCents ? (result.depositCents / 100).toFixed(2) : ''),
    );
    return result;
  }, [token]);

  useEffect(() => {
    void load()
      .catch(() => setFailed(true))
      .finally(() => setLoading(false));
  }, [load]);

  useEffect(() => {
    if (!order) return;
    document.title = `${copy.kicker} ${order.number} · ${order.estimateNumber} | PaidQuick`;
  }, [order, copy.kicker]);

  async function decide(decision: 'approve' | 'reject') {
    if (!order || order.status !== 'sent' || order.closed || busy) return;
    setBusy(decision);
    try {
      await apiFetch(`/api/change-order-links/${encodeURIComponent(token)}/${decision}`, {
        method: 'POST',
        schema: changeOrderDecisionResponseSchema,
      });
      await load();
      toast.success(decision === 'approve' ? copy.approveSuccess : copy.rejectSuccess);
    } catch (decisionError) {
      toast.error(apiErrorMessage(decisionError, copy.error));
      await load().catch(() => undefined);
    } finally {
      setBusy(null);
    }
  }

  async function reportDeposit() {
    if (!order || !reportMethod || order.status !== 'approved' || reportBusy) return;
    const amountCents = parseMoneyToCents(reportAmount);
    if (amountCents === null) {
      toast.error(copy.amountError);
      return;
    }
    setReportBusy(true);
    try {
      await apiFetch(`/api/change-order-links/${encodeURIComponent(token)}/payments/report`, {
        method: 'POST',
        body: JSON.stringify({ amountCents, method: reportMethod, note: reportNote || undefined }),
        schema: changeOrderDepositReportResponseSchema,
      });
      await load();
      setReportNote('');
      toast.success(copy.reportSuccess);
    } catch (reportError) {
      toast.error(apiErrorMessage(reportError, copy.error));
    } finally {
      setReportBusy(false);
    }
  }

  if (loading)
    return (
      <main
        className="flex min-h-dvh items-center justify-center px-4 text-sm text-muted-foreground"
        aria-busy="true"
      >
        <LoaderCircle
          className="mr-2 size-5 animate-spin motion-reduce:animate-none"
          aria-hidden="true"
        />
        {copy.loading}
      </main>
    );
  if (failed || !order)
    return (
      <main className="flex min-h-dvh items-center justify-center px-4">
        <div className="grid max-w-md gap-3 text-center">
          <AlertCircle className="mx-auto size-8 text-destructive" aria-hidden="true" />
          <h1 className="text-2xl font-semibold">{copy.unavailable}</h1>
          <p className="text-muted-foreground">{copy.unavailableBody}</p>
        </div>
      </main>
    );

  const open = order.status === 'sent' && !order.closed;

  return (
    <main className="min-h-dvh bg-muted/30 px-4 py-8 sm:px-6 sm:py-12">
      <div className="mx-auto grid w-full max-w-3xl gap-6">
        <header className="rounded-2xl border bg-card p-6 shadow-sm sm:p-8">
          <p className="text-sm font-medium text-primary">{copy.kicker}</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">
            {order.number} · {order.estimateNumber}
          </h1>
          <p className="mt-2 text-muted-foreground">
            {copy.context(order.senderName, order.estimateNumber)}
          </p>
        </header>

        <article className="overflow-hidden rounded-2xl border bg-card shadow-sm">
          <div className="grid gap-5 border-b p-6 sm:grid-cols-2 sm:p-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                {copy.from}
              </p>
              <p className="mt-1 font-medium">{order.senderName}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                {copy.preparedFor}
              </p>
              <p className="mt-1 font-medium">{order.clientName}</p>
            </div>
          </div>
          <div className="grid gap-6 p-6 sm:p-8">
            {order.reason ? (
              <div className="rounded-xl bg-muted/50 p-4">
                <h2 className="font-medium">{copy.why}</h2>
                <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">
                  {order.reason}
                </p>
              </div>
            ) : null}
            <div>
              <div className="mb-4 flex items-center gap-2">
                <FilePlus2 className="size-5 text-primary" aria-hidden="true" />
                <h2 className="text-lg font-semibold">{copy.changes}</h2>
              </div>
              <div className="divide-y rounded-xl border">
                {order.lines.map((line, index) => (
                  <div
                    className="flex min-w-0 items-start justify-between gap-4 p-4"
                    key={`${index}-${line.description}`}
                  >
                    <div className="min-w-0">
                      <p className="break-words font-medium">
                        {line.rateCents < 0 ? `${copy.removed}: ` : ''}
                        {line.description}
                      </p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {line.quantity} × {money(line.rateCents)}
                      </p>
                    </div>
                    <p className="shrink-0 font-medium">{money(line.amountCents, true)}</p>
                  </div>
                ))}
              </div>
            </div>
            <dl className="grid gap-2 border-t pt-5 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">
                  {copy.originalTotal(order.estimateNumber)}
                </dt>
                <dd>{money(order.originalTotalCents)}</dd>
              </div>
              {order.previousTotalCents !== order.originalTotalCents ? (
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">{copy.previousTotal}</dt>
                  <dd>{money(order.previousTotalCents)}</dd>
                </div>
              ) : null}
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">
                  {copy.change} ({order.number})
                </dt>
                <dd className="font-medium">{money(order.changeTotalCents, true)}</dd>
              </div>
              <div className="mt-2 flex justify-between gap-4 border-t pt-3 text-lg font-semibold">
                <dt>{copy.newTotal}</dt>
                <dd>
                  {money(
                    order.status === 'rejected' ? order.previousTotalCents : order.newTotalCents,
                  )}
                </dd>
              </div>
              {order.depositCents && order.status !== 'rejected' ? (
                <div className="flex justify-between gap-4 text-sm">
                  <dt className="text-muted-foreground">{copy.depositAfterApproval}</dt>
                  <dd className="font-medium">{money(order.depositCents)}</dd>
                </div>
              ) : null}
              {order.taxRatePercent > 0 ? (
                <p className="text-xs text-muted-foreground">
                  {copy.taxNote(order.taxRatePercent)}
                </p>
              ) : null}
            </dl>
          </div>
        </article>

        <section
          className="grid gap-4 rounded-2xl border border-primary/20 bg-primary/[0.06] p-6 sm:p-8"
          aria-labelledby="change-order-decision-heading"
        >
          <div className="flex gap-3">
            <ShieldCheck className="mt-0.5 size-6 shrink-0 text-primary" aria-hidden="true" />
            <div>
              <h2 id="change-order-decision-heading" className="text-xl font-semibold">
                {copy.review}
              </h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                {copy.plain(order.senderName)}
              </p>
            </div>
          </div>
          {open ? (
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button
                type="button"
                size="lg"
                onClick={() => void decide('approve')}
                disabled={Boolean(busy)}
              >
                {busy === 'approve' ? (
                  <LoaderCircle className="animate-spin motion-reduce:animate-none" />
                ) : (
                  <CheckCircle2 />
                )}
                {busy === 'approve' ? copy.approving : copy.approve}
              </Button>
              <Button
                type="button"
                size="lg"
                variant="outline"
                onClick={() => void decide('reject')}
                disabled={Boolean(busy)}
              >
                {busy === 'reject' ? (
                  <LoaderCircle className="animate-spin motion-reduce:animate-none" />
                ) : (
                  <XCircle />
                )}
                {busy === 'reject' ? copy.rejecting : copy.reject}
              </Button>
            </div>
          ) : (
            <div className="flex items-start gap-3 rounded-lg border border-primary/30 bg-card p-4 text-sm">
              {order.status === 'rejected' ? (
                <XCircle className="mt-0.5 size-5 text-destructive" aria-hidden="true" />
              ) : order.status === 'approved' ? (
                <CheckCircle2 className="mt-0.5 size-5 text-primary" aria-hidden="true" />
              ) : (
                <AlertCircle className="mt-0.5 size-5 text-muted-foreground" aria-hidden="true" />
              )}
              <div>
                <p className="font-medium">
                  {order.status === 'approved'
                    ? copy.approved
                    : order.status === 'rejected'
                      ? copy.rejected
                      : copy.closed}
                </p>
                {order.decisionAt ? (
                  <p className="mt-1 text-muted-foreground">
                    {copy.recorded}: {dateLabel(order.decisionAt, language)}
                  </p>
                ) : null}
              </div>
            </div>
          )}
        </section>

        {order.depositCents && order.status === 'approved' ? (
          <section
            className="grid gap-5 rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.06] p-6 sm:p-8"
            aria-labelledby="change-order-deposit-heading"
          >
            <div>
              <p className="text-sm font-medium text-emerald-700 dark:text-emerald-300">
                {copy.depositKicker}
              </p>
              <h2 id="change-order-deposit-heading" className="mt-1 text-xl font-semibold">
                {copy.depositHeading(money(order.depositCents))}
              </h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                {copy.depositDisclosure}
              </p>
            </div>
            {order.depositPayment.report ? (
              <div className="rounded-xl border bg-card p-4 text-sm">
                <p className="font-medium">
                  {order.depositPayment.report.status === 'confirmed'
                    ? copy.depositConfirmed
                    : order.depositPayment.report.status === 'rejected'
                      ? copy.depositRejected
                      : copy.depositReported}
                </p>
                <p className="mt-1 text-muted-foreground">
                  {money(order.depositPayment.report.reportedAmountCents)} {copy.via}{' '}
                  {order.depositPayment.methods.find(
                    (method) => method.key === order.depositPayment.report?.method,
                  )?.label ?? order.depositPayment.report.method}
                </p>
              </div>
            ) : order.invoiced ? (
              <p className="rounded-xl border bg-card p-4 text-sm text-muted-foreground">
                {copy.invoiced}
              </p>
            ) : order.depositPayment.methods.length === 0 ? (
              <p className="rounded-xl border bg-card p-4 text-sm text-muted-foreground">
                {copy.noDestination}
              </p>
            ) : (
              <>
                <div className="grid gap-3 sm:grid-cols-2">
                  {order.depositPayment.methods.map((method) => (
                    <div className="rounded-xl border bg-card p-4" key={method.key}>
                      <h3 className="font-medium">{method.label}</h3>
                      <p className="mt-2 whitespace-pre-wrap break-words text-sm">{method.value}</p>
                      <p className="mt-2 text-xs text-muted-foreground">{method.prefillNote}</p>
                      {method.actionUrl ? (
                        <Button asChild type="button" variant="outline" size="sm" className="mt-3">
                          <a href={method.actionUrl} target="_blank" rel="noopener noreferrer">
                            {copy.open} {method.label}
                            <ExternalLink aria-hidden="true" />
                          </a>
                        </Button>
                      ) : null}
                    </div>
                  ))}
                </div>
                <div className="grid gap-4 rounded-xl border bg-card p-4">
                  <div>
                    <h3 className="font-medium">{copy.iPaid}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{copy.reportInstructions}</p>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label htmlFor="co-report-amount" className="grid gap-1 text-sm font-medium">
                      {copy.amountUsd}
                      <input
                        id="co-report-amount"
                        className="h-10 rounded-md border border-input bg-background px-3"
                        inputMode="decimal"
                        value={reportAmount}
                        onChange={(event) => setReportAmount(event.target.value)}
                      />
                    </label>
                    <label htmlFor="co-report-method" className="grid gap-1 text-sm font-medium">
                      {copy.method}
                      <select
                        id="co-report-method"
                        className="h-10 rounded-md border border-input bg-background px-3"
                        value={reportMethod}
                        onChange={(event) => setReportMethod(event.target.value)}
                      >
                        {order.depositPayment.methods.map((method) => (
                          <option value={method.key} key={method.key}>
                            {method.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <label htmlFor="co-report-note" className="grid gap-1 text-sm font-medium">
                    {copy.noteOptional}
                    <Textarea
                      id="co-report-note"
                      value={reportNote}
                      onChange={(event) => setReportNote(event.target.value)}
                      placeholder={copy.notePlaceholder}
                      maxLength={500}
                      rows={2}
                    />
                  </label>
                  <Button type="button" onClick={() => void reportDeposit()} disabled={reportBusy}>
                    {reportBusy ? copy.reporting : copy.report}
                  </Button>
                </div>
              </>
            )}
          </section>
        ) : null}
      </div>
    </main>
  );
}
