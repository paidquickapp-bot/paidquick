import { describe, expect, it } from 'vitest';
import { buildInvoicePaymentDocument } from '@/lib/business/invoice-payment-document';

describe('effective invoice payment document', () => {
  it('includes direct destinations and instruction-only values', () => {
    const document = buildInvoicePaymentDocument(
      { title: 'INVOICE', notes: 'Send payment to $your-cashtag and include [number].' },
      [
        {
          key: 'cashApp',
          label: 'Cash App',
          value: '$wallis35',
          actionUrl: 'https://cash.app/$wallis35/434',
          prefillNote: 'Open the Cash App destination.',
        },
        {
          key: 'zelle',
          label: 'Zelle',
          value: 'zelle@example.test; use INV-001.',
          actionUrl: null,
          prefillNote: 'Follow the Zelle instructions.',
        },
      ],
      'INV-001',
    );

    expect(document.notes).toContain('Send payment to $wallis35 and include INV-001.');
    expect(document.notes).toContain('Payment options:');
    expect(document.notes).toContain('Payment destination: https://cash.app/$wallis35/434');
    expect(document.notes).toContain('Zelle: zelle@example.test; use INV-001.');
  });
});
