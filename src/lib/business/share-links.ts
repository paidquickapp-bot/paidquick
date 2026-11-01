// @polsia:user-owned — WhatsApp / text-message share links for invoice and estimate links.
import type { DocumentLanguage } from '@/lib/contracts/document-language';

/**
 * Normalizes a phone number for wa.me / sms: links.
 * US numbers become 1XXXXXXXXXX; numbers written with a leading + keep their country code.
 * Returns null for anything that does not look like a phone number (e.g. an email).
 */
export function normalizeSharePhone(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.includes('@')) return null;
  if (!/^[+\d\s().-]+$/.test(trimmed)) return null;
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length === 10 && /^[2-9]/.test(digits)) return `1${digits}`;
  if (digits.length === 11 && digits.startsWith('1')) return digits;
  if (trimmed.startsWith('+') && digits.length >= 8 && digits.length <= 15) return digits;
  return null;
}

/** https://wa.me/?text=… or https://wa.me/<digits>?text=… when the client phone is known. */
export function buildWhatsAppUrl(message: string, phone?: string | null): string {
  const digits = normalizeSharePhone(phone);
  return `https://wa.me/${digits ?? ''}?text=${encodeURIComponent(message)}`;
}

/**
 * `sms:<phone>?&body=…` works on both iOS and Android (iOS ignores the first `?`
 * segment, Android ignores the empty `&`). Without a phone the user picks the contact.
 */
export function buildSmsUrl(message: string, phone?: string | null): string {
  const digits = normalizeSharePhone(phone);
  return `sms:${digits ? `+${digits}` : ''}?&body=${encodeURIComponent(message)}`;
}

export type ShareMessageInput = {
  kind: 'invoice' | 'estimate';
  language: DocumentLanguage;
  clientName?: string | null;
  documentNumber: string;
  businessName?: string | null;
  /** Already formatted, e.g. "$1,250.00". */
  total?: string | null;
  link: string;
};

/** Prefilled message in the customer's document language. */
export function buildShareMessage(input: ShareMessageInput): string {
  const client = input.clientName?.trim();
  const business = input.businessName?.trim();
  const total = input.total?.trim();
  if (input.language === 'es') {
    const noun = input.kind === 'invoice' ? 'factura' : 'cotización';
    const action =
      input.kind === 'invoice'
        ? 'Puedes verla y pagarla aquí'
        : 'Puedes revisarla y aprobarla aquí';
    return [
      `Hola${client ? ` ${client}` : ''}, aquí está tu ${noun} ${input.documentNumber}`,
      business ? ` de ${business}` : '',
      total ? ` por ${total}` : '',
      `. ${action}: ${input.link}`,
    ].join('');
  }
  const noun = input.kind === 'invoice' ? 'invoice' : 'estimate';
  const action =
    input.kind === 'invoice'
      ? 'You can view and pay it here'
      : 'You can review and approve it here';
  return [
    `Hi${client ? ` ${client}` : ''}, here is your ${noun} ${input.documentNumber}`,
    business ? ` from ${business}` : '',
    total ? ` for ${total}` : '',
    `. ${action}: ${input.link}`,
  ].join('');
}

/** First value that is a usable phone number (e.g. the invoice's client contact), or null. */
export function findSharePhone(
  candidates: ReadonlyArray<string | null | undefined>,
): string | null {
  for (const candidate of candidates) {
    if (candidate && normalizeSharePhone(candidate)) return candidate.trim();
  }
  return null;
}

/** The contact segment of a stored "Name | Contact | Address" party line, e.g. the Bill to row. */
export function partyContactSegment(value: string | null | undefined): string | null {
  if (!value) return null;
  const [, contact = ''] = value.split(' | ');
  return contact.trim() || null;
}

export type ReminderMessageInput = {
  language: DocumentLanguage;
  clientName?: string | null;
  businessName?: string | null;
  documentNumber: string;
  /** Already formatted balance due, e.g. "$640.93". */
  amountDue: string;
  link: string;
};

/** Polite, short payment-reminder text for an unpaid invoice, in the invoice's language. */
export function buildReminderMessage(input: ReminderMessageInput): string {
  const client = input.clientName?.trim();
  const business = input.businessName?.trim();
  if (input.language === 'es') {
    const greeting = `Hola${client ? ` ${client}` : ''}, `;
    const reminder = `te recordamos amablemente que la factura ${input.documentNumber} tiene un saldo pendiente de ${input.amountDue}.`;
    return [
      greeting,
      business ? `te escribe ${business}. T${reminder.slice(1)}` : reminder,
      ` Puedes verla y pagarla aquí: ${input.link}`,
      ' ¡Gracias!',
    ].join('');
  }
  const greeting = `Hi${client ? ` ${client}` : ''}, `;
  const reminder = `just a friendly reminder that invoice ${input.documentNumber} has ${input.amountDue} due.`;
  return [
    greeting,
    business ? `this is ${business}. J${reminder.slice(1)}` : reminder,
    ` You can view and pay it here: ${input.link}`,
    ' Thank you!',
  ].join('');
}
