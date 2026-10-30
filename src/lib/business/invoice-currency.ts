// @polsia:user-owned — safely reads the currency captured with an invoice draft.
import type { CurrencyCode } from '@/lib/business/invoice';

const currencies: readonly CurrencyCode[] = ['USD', 'EUR', 'GBP', 'CAD', 'AUD'];

export function getInvoiceCurrency(sourceDraft: unknown): CurrencyCode {
  if (typeof sourceDraft !== 'object' || sourceDraft === null || Array.isArray(sourceDraft)) {
    return 'USD';
  }
  const options = (sourceDraft as { options?: unknown }).options;
  if (typeof options !== 'object' || options === null || Array.isArray(options)) return 'USD';
  const currency = (options as { currency?: unknown }).currency;
  return currencies.includes(currency as CurrencyCode) ? (currency as CurrencyCode) : 'USD';
}
