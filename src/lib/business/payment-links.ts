// @polsia:user-owned — safe, provider-specific payment destination projection.

import type { CurrencyCode } from '@/lib/business/invoice';
import type {
  PaymentInstructions,
  PaymentMethodKey,
  PaymentMethodOption,
} from '@/lib/contracts/invoice-payments';

const labels: Record<PaymentMethodKey, string> = {
  stripePaymentLink: 'Stripe Payment Link',
  paypal: 'PayPal.Me',
  venmo: 'Venmo',
  cashApp: 'Cash App',
  squarePaymentLink: 'Square Payment Link',
  zelle: 'Zelle',
  bankTransfer: 'Bank transfer',
  check: 'Check',
};

export function paymentMethodLabel(key: PaymentMethodKey): string {
  return labels[key];
}

function safeHttps(value: string | null): string | null {
  if (!value) return null;
  try {
    const trimmed = value.trim();
    const url = new URL(trimmed);
    return url.protocol === 'https:' && Boolean(url.hostname) ? trimmed : null;
  } catch {
    return null;
  }
}

export function normalizeCashAppCashtag(value: string | null | undefined): string | null {
  const trimmed = value?.trim() ?? '';
  return /^\$[A-Za-z0-9][A-Za-z0-9._-]*$/.test(trimmed) && trimmed !== '$your-cashtag'
    ? trimmed
    : null;
}

export function normalizeCashAppDestination(value: string | null | undefined): string | null {
  const cashtag = normalizeCashAppCashtag(value);
  if (cashtag) return cashtag;

  const safe = safeHttps(value ?? null);
  if (!safe) return null;
  try {
    const url = new URL(safe);
    return ['cash.app', 'www.cash.app'].includes(url.hostname.toLowerCase()) ? safe : null;
  } catch {
    return null;
  }
}

const unresolvedPaymentPlaceholderPatterns = [
  { token: '$your-cashtag', pattern: /\$your-cashtag\b/i },
  { token: '@your-venmo-username', pattern: /@your-venmo-username\b/i },
  { token: 'your-email@example.com', pattern: /\byour-email@example\.com\b/i },
  { token: '[number]', pattern: /\[number\]/i },
] as const;

export function findUnresolvedPaymentPlaceholders(
  values: readonly (string | null | undefined)[],
): string[] {
  return unresolvedPaymentPlaceholderPatterns
    .filter(({ pattern }) =>
      values.some((value) => typeof value === 'string' && pattern.test(value)),
    )
    .map(({ token }) => token);
}

export function resolveInvoicePaymentText(
  value: string,
  invoiceNumber?: string,
  cashAppValue?: string | null,
  sourceInvoiceNumber?: string,
): string {
  const resolvedNumber = invoiceNumber?.trim() ?? '';
  const resolvedCashApp = normalizeCashAppDestination(cashAppValue) ?? '';
  let resolved = value
    .replaceAll('[number]', resolvedNumber || '[number]')
    .replaceAll('$your-cashtag', resolvedCashApp || '$your-cashtag');
  const sourceNumber = sourceInvoiceNumber?.trim();
  if (sourceNumber && resolvedNumber && sourceNumber !== resolvedNumber) {
    resolved = resolved.replaceAll(
      `Include invoice ${sourceNumber}`,
      `Include invoice ${resolvedNumber}`,
    );
  }
  return resolved;
}

export function buildCashAppPaymentInstruction(
  cashAppValue: string | null | undefined,
  invoiceNumber: string,
): string | null {
  const destination = normalizeCashAppDestination(cashAppValue);
  const number = invoiceNumber.trim();
  if (!destination || !number) return null;
  return `Payment method: Cash App\nSend payment directly to: ${destination}\nInclude invoice ${number} in the payment note.`;
}

function cashAppAction(
  value: string | null,
  outstandingCents: number,
  currency: CurrencyCode,
): string | null {
  const cashtag = normalizeCashAppCashtag(value);
  const destination = normalizeCashAppDestination(value);
  if (destination && !cashtag) return destination;
  if (!cashtag || currency !== 'USD' || outstandingCents <= 0) return null;
  const amount = (outstandingCents / 100).toString();
  return `https://cash.app/${cashtag}/${amount}`;
}

function paypalAction(
  value: string | null,
  outstandingCents: number,
  currency: CurrencyCode,
): string | null {
  const safe = safeHttps(value);
  if (!safe) return null;
  try {
    const url = new URL(safe);
    if (!['paypal.me', 'www.paypal.me'].includes(url.hostname.toLowerCase())) return null;
    if (currency !== 'USD') return safe;
    url.pathname = `${url.pathname.replace(/\/$/, '')}/${(outstandingCents / 100).toFixed(2)}USD`;
    return url.toString();
  } catch {
    return null;
  }
}

export function buildPaymentMethodOptions(
  instructions: PaymentInstructions,
  outstandingCents: number,
  currency: CurrencyCode,
  invoiceNumber?: string,
): PaymentMethodOption[] {
  const options: PaymentMethodOption[] = [];
  const cashAppValue = normalizeCashAppDestination(instructions.cashApp);
  const resolveText = (value: string) =>
    resolveInvoicePaymentText(value, invoiceNumber, cashAppValue);
  const add = (
    key: PaymentMethodKey,
    value: string | null,
    actionUrl: string | null,
    prefillNote: string,
  ) => {
    if (!value?.trim()) return;
    options.push({
      key,
      label: paymentMethodLabel(key),
      value: resolveText(value.trim()),
      actionUrl,
      prefillNote: resolveText(prefillNote),
    });
  };

  add(
    'stripePaymentLink',
    instructions.stripePaymentLink,
    safeHttps(instructions.stripePaymentLink),
    'This saved Stripe Payment Link opens unchanged; its configured items and amount are controlled by the freelancer.',
  );
  add(
    'paypal',
    instructions.paypal,
    paypalAction(instructions.paypal, outstandingCents, currency),
    currency === 'USD'
      ? 'PayPal.Me requests the outstanding USD amount, using the current payment target. The invoice number is not included in the provider URL.'
      : 'PayPal.Me opens the saved destination unchanged for this invoice currency. PaidQuick does not add amount or invoice-number parameters.',
  );
  add(
    'venmo',
    instructions.venmo,
    safeHttps(instructions.venmo),
    'Venmo opens the saved destination unchanged; PaidQuick does not invent amount or invoice-number parameters.',
  );
  add(
    'cashApp',
    instructions.cashApp,
    cashAppAction(instructions.cashApp, outstandingCents, currency),
    'Opens Cash App with the invoice amount filled in.',
  );
  add(
    'squarePaymentLink',
    instructions.squarePaymentLink,
    safeHttps(instructions.squarePaymentLink),
    'This saved Square Payment Link opens unchanged; PaidQuick does not rewrite its amount or invoice details.',
  );
  add(
    'zelle',
    instructions.zelle,
    null,
    'Follow the freelancer’s Zelle instructions. No provider URL prefill is available.',
  );
  add(
    'bankTransfer',
    instructions.bankTransfer,
    null,
    'Follow the freelancer’s bank-transfer instructions. No provider URL prefill is available.',
  );
  add(
    'check',
    instructions.check,
    null,
    'Follow the freelancer’s check instructions. No provider URL prefill is available.',
  );
  return options;
}

export function isSafeProviderUrl(value: string): boolean {
  return safeHttps(value) !== null;
}
