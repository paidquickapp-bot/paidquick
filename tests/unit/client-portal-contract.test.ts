import { describe, expect, it } from 'vitest';
import { buildInvoiceReceiptDocument } from '@/lib/business/invoice-receipt';
import { clientPortalResponseSchema } from '@/lib/contracts/client-portal';

const invoiceDocument = {
  title: 'Invoice',
  meta: [
    { label: 'Issue date', value: '2026-10-01' },
    { label: 'Due date', value: '2026-10-15' },
  ],
  totalCents: 12500,
};

describe('client invoice portal contract', () => {
  it('accepts a client-safe invoice with a receipt document', () => {
    const receipt = buildInvoiceReceiptDocument({
      invoiceNumber: 'INV-42',
      paidAt: '2026-10-07T12:00:00.000Z',
      amountCents: 5000,
      method: 'Online checkout',
    });
    const result = clientPortalResponseSchema.parse({
      clientName: 'Acme Co.',
      portalUrl: 'https://www.paidquickapp.com/portal/secret-token',
      invoices: [
        {
          id: 'invoice-1',
          token: 'invoice-token',
          hostedUrl: 'https://www.paidquickapp.com/invoice/invoice-token',
          qr: {
            value: 'https://www.paidquickapp.com/invoice/invoice-token',
            label: 'Scan to open this invoice and choose a payment option.',
          },
          fileName: 'paidquick-invoice-INV-42.pdf',
          invoiceNumber: 'INV-42',
          issueDate: '2026-10-01',
          dueDate: '2026-10-15',
          totalCents: 12500,
          lateFeeCents: 0,
          currency: 'USD',
          status: 'partial',
          documentSpec: invoiceDocument,
          payments: {
            summary: {
              totalCents: 12500,
              paidCents: 5000,
              remainingCents: 7500,
              pendingCents: 0,
              reportedCents: 0,
              status: 'partial',
            },
            methods: [],
          },
          receipts: [
            {
              id: 'payment-1',
              paidAt: '2026-10-07T12:00:00.000Z',
              amountCents: 5000,
              method: 'Online checkout',
              fileName: receipt.fileName,
              documentSpec: receipt.documentSpec,
            },
          ],
        },
      ],
    });
    expect(result.invoices[0]?.receipts[0]?.documentSpec.title).toBe('Payment receipt');
  });

  it('rejects an invoice that exposes an internal payment identifier', () => {
    const result = clientPortalResponseSchema.safeParse({
      clientName: 'Acme Co.',
      portalUrl: 'https://www.paidquickapp.com/portal/secret-token',
      invoices: [{ providerSessionId: 'internal-secret' }],
    });
    expect(result.success).toBe(false);
  });
});
