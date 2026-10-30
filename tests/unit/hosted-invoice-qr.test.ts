import { describe, expect, it } from 'vitest';
import {
  HOSTED_INVOICE_QR_LABEL,
  buildHostedInvoiceQr,
  hostedInvoiceQrSchema,
} from '@/lib/business/hosted-invoice-qr';

describe('hosted invoice QR payload', () => {
  it('builds an absolute URL containing only the opaque invoice token', () => {
    const payload = buildHostedInvoiceQr('https://paidquick.example', 'token-A_123');

    expect(payload).toEqual({
      value: 'https://paidquick.example/invoice/token-A_123',
      label: HOSTED_INVOICE_QR_LABEL,
    });
    expect(payload.value).not.toContain('checkout');
    expect(payload.value).not.toContain('amount');
    expect(hostedInvoiceQrSchema.parse(payload)).toEqual(payload);
  });

  it('isolates tokens as URL path segments', () => {
    const payload = buildHostedInvoiceQr('https://paidquick.example/', 'token/with spaces');

    expect(payload.value).toBe('https://paidquick.example/invoice/token%2Fwith%20spaces');
  });

  it('rejects a missing token', () => {
    expect(() => buildHostedInvoiceQr('https://paidquick.example', '   ')).toThrow(
      'Hosted invoice token is required.',
    );
  });
});
