// @polsia:user-owned — deterministic QR payload for hosted Pro invoices.

import { z } from 'zod';
import { hostedInvoicePath } from '@/lib/business/canonical-url';

export const hostedInvoiceQrSchema = z.object({
  value: z.string().url(),
  label: z.string().min(1),
});

export type HostedInvoiceQr = z.infer<typeof hostedInvoiceQrSchema>;

export const HOSTED_INVOICE_QR_LABEL =
  'Scan to open this invoice and choose a payment option. PaidQuick does not process or collect these funds.';

export function buildHostedInvoiceQr(siteOrigin: string, token: string): HostedInvoiceQr {
  const baseOrigin = siteOrigin.endsWith('/') ? siteOrigin : `${siteOrigin}/`;
  const value = new URL(hostedInvoicePath(token), baseOrigin).toString();
  return hostedInvoiceQrSchema.parse({ value, label: HOSTED_INVOICE_QR_LABEL });
}
