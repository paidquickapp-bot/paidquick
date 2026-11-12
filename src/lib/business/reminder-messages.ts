// @polsia:user-owned — free, copy-and-send payment reminder messages (no account needed).
// These are text templates the freelancer sends themselves. Automatic scheduled reminders stay Pro.

export type ReminderTone = 'friendly' | 'firm' | 'final';
export type ReminderLanguage = 'en' | 'es';

export const REMINDER_TONES: ReminderTone[] = ['friendly', 'firm', 'final'];

/** Days the final notice gives the client to pay. */
export const FINAL_NOTICE_DAYS = 10;

export interface ReminderMessageInput {
  businessName: string;
  clientName: string;
  invoiceNumber: string;
  /** Already formatted, e.g. "$490.00". */
  amount: string;
  /** ISO date (YYYY-MM-DD) or empty. */
  dueDate: string;
  /** ISO date used as "today" for the final-notice deadline (tests pass a fixed value). */
  today?: string;
}

function parseIsoDate(value: string | undefined): Date | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [y = 0, m = 1, d = 1] = value.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatReminderDate(value: string | undefined, language: ReminderLanguage): string {
  const date = parseIsoDate(value);
  if (!date) return '';
  return new Intl.DateTimeFormat(language === 'es' ? 'es-US' : 'en-US', {
    day: 'numeric',
    month: language === 'es' ? 'long' : 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

function addDays(iso: string, days: number): string {
  const date = parseIsoDate(iso) ?? new Date();
  const next = new Date(date.getTime() + days * 86_400_000);
  return next.toISOString().slice(0, 10);
}

function todayIso(): string {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

export function buildReminderMessage(
  tone: ReminderTone,
  language: ReminderLanguage,
  input: ReminderMessageInput,
): string {
  const es = language === 'es';
  const client = input.clientName.trim();
  const business = input.businessName.trim();
  const number = input.invoiceNumber.trim();
  const amount = input.amount.trim();
  const due = formatReminderDate(input.dueDate, language);
  const today = input.today ?? todayIso();
  // Never ask for payment before the invoice is even due.
  const base = parseIsoDate(input.dueDate) && input.dueDate > today ? input.dueDate : today;
  const payBy = formatReminderDate(addDays(base, FINAL_NOTICE_DAYS), language);

  const hello = es ? (client ? `Hola ${client},` : 'Hola,') : client ? `Hi ${client},` : 'Hi,';
  const invoice = es
    ? `la factura${number ? ` ${number}` : ''}${amount ? ` por ${amount}` : ''}`
    : `invoice${number ? ` ${number}` : ''}${amount ? ` for ${amount}` : ''}`;
  const signOff = business ? `\n\n${business}` : '';

  let body: string;
  if (tone === 'friendly') {
    body = es
      ? `${hello} le recuerdo amablemente que ${invoice} ${due ? `vence el ${due}` : 'está pendiente'}. Las opciones de pago están en la factura. Si tiene alguna pregunta, con gusto le ayudo. ¡Gracias!`
      : `${hello} just a friendly reminder that ${invoice} ${due ? `is due ${due}` : 'is still open'}. Payment options are on the invoice. Let me know if you have any questions. Thank you!`;
  } else if (tone === 'firm') {
    body = es
      ? `${hello} ${invoice} ${due ? `venció el ${due} y ` : ''}sigue pendiente. ¿Podría enviar el pago hoy o decirme cuándo puedo esperarlo? Las opciones de pago están en la factura. Gracias.`
      : `${hello} ${invoice} ${due ? `was due ${due} and ` : ''}is still unpaid. Could you send payment today, or let me know when I can expect it? Payment options are on the invoice. Thank you.`;
  } else {
    body = es
      ? `${hello} este es un aviso final sobre ${invoice}${due ? `, que venció el ${due}` : ''}. Por favor pague a más tardar el ${payBy} o comuníquese conmigo para acordar un plan de pagos. Si no recibo respuesta, tendré que tomar los siguientes pasos para cobrar este saldo.`
      : `${hello} this is a final notice for ${invoice}${due ? `, which was due ${due}` : ''}. Please pay by ${payBy} or contact me to set up a payment plan. If I don't hear back, I'll need to take the next steps to collect this balance.`;
  }
  return `${body}${signOff}`;
}

export function reminderSubject(language: ReminderLanguage, invoiceNumber: string): string {
  const number = invoiceNumber.trim();
  return language === 'es'
    ? `Recordatorio de pago${number ? `: factura ${number}` : ''}`
    : `Payment reminder${number ? `: invoice ${number}` : ''}`;
}

export function smsHref(message: string): string {
  return `sms:?&body=${encodeURIComponent(message)}`;
}

export function whatsappHref(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

export function mailtoHref(subject: string, message: string, to = ''): string {
  return `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
}
