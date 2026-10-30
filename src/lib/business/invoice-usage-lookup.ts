// @polsia:user-owned — latest-recipient guard for guest invoice usage lookups.
import { type InvoiceUsageResponse, invoiceUsageLookupSchema } from '@/lib/contracts/invoice-usage';

export type InvoiceUsageLookupResult =
  | { status: 'success'; email: string | null; usage: InvoiceUsageResponse }
  | { status: 'error'; email: string | null; error: unknown }
  | { status: 'invalid' }
  | { status: 'stale' };

export function createInvoiceUsageLookup(
  fetchUsage: (email: string | null) => Promise<InvoiceUsageResponse>,
) {
  let currentRequest = 0;

  return {
    invalidate() {
      currentRequest += 1;
    },

    async load(email: string | null): Promise<InvoiceUsageLookupResult> {
      const request = ++currentRequest;
      let normalizedEmail: string | null = null;
      if (email !== null) {
        const parsed = invoiceUsageLookupSchema.safeParse({ email });
        if (!parsed.success) return { status: 'invalid' };
        normalizedEmail = parsed.data.email;
      }

      try {
        const usage = await fetchUsage(normalizedEmail);
        return request === currentRequest
          ? { status: 'success', email: normalizedEmail, usage }
          : { status: 'stale' };
      } catch (error) {
        return request === currentRequest
          ? { status: 'error', email: normalizedEmail, error }
          : { status: 'stale' };
      }
    },
  };
}
