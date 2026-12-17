// @polsia:user-owned — focused coverage for invoice duplication and payment isolation.
// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from 'vitest';

const routeMocks = vi.hoisted(() => ({
  findFirst: vi.fn(),
  paymentSettingsFindUnique: vi.fn(),
  defaultsFindUnique: vi.fn(),
  hostedFindMany: vi.fn(),
  requireProAccess: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/business/pro-access', () => ({
  requireAccountAccess: async (request: Request) => ({
    user: await routeMocks.requireProAccess(request),
    pro: false,
  }),
}));
vi.mock('@/lib/db', () => ({
  prisma: {
    hostedInvoice: {
      findFirst: routeMocks.findFirst,
      findMany: routeMocks.hostedFindMany,
    },
    invoicePaymentSettings: { findUnique: routeMocks.paymentSettingsFindUnique },
    invoiceDefaults: { findUnique: routeMocks.defaultsFindUnique },
  },
}));

import { GET } from '@/app/api/invoices/[id]/duplicate/route';

const user = { id: 'account-1' };

const documentSpec = {
  title: 'INVOICE',
  subtitle: 'PaidQuick Studio',
  meta: [
    { label: 'Issue date', value: '2026-10-01' },
    { label: 'Due date', value: '2026-10-15' },
    { label: 'Bill to', value: 'Client Co. | billing@example.test | Dallas, TX' },
    { label: 'From', value: 'PaidQuick Studio | owner@example.test | Austin, TX' },
  ],
  lineItems: [{ description: 'Design', quantity: 2, unitAmountCents: 12500 }],
  totalCents: 25000,
  notes: 'Tax: 0%',
  footer: 'Thank you.',
};

function request() {
  return new Request('https://paidquick.test/api/invoices/invoice-1/duplicate');
}

describe('invoice duplication route', () => {
  beforeEach(() => {
    routeMocks.findFirst.mockReset();
    routeMocks.paymentSettingsFindUnique.mockReset();
    routeMocks.defaultsFindUnique.mockReset();
    routeMocks.hostedFindMany.mockReset();
    routeMocks.requireProAccess.mockReset();
    routeMocks.requireProAccess.mockResolvedValue(user);
    routeMocks.paymentSettingsFindUnique.mockResolvedValue({ cashApp: '$wallis35' });
    routeMocks.defaultsFindUnique.mockResolvedValue({
      numberPrefix: 'INV',
      nextSequence: 1,
    });
    routeMocks.hostedFindMany.mockResolvedValue([{ invoiceNumber: 'INV-014' }]);
  });

  it('returns an editable source snapshot and falls back to the stored recipient email', async () => {
    routeMocks.findFirst.mockResolvedValue({
      id: 'invoice-1',
      userId: user.id,
      senderName: 'PaidQuick Studio',
      clientName: 'Client Co.',
      clientEmail: 'billing@example.test',
      // Database rows always carry these columns (null when unset).
      savedClientId: null,
      language: 'en',
      invoiceNumber: 'INV-014',
      createdAt: new Date('2026-10-01T12:00:00.000Z'),
      documentSpec,
      sourceDraft: {
        draft: {
          businessName: 'PaidQuick Studio',
          businessContact: 'owner@example.test',
          businessAddress: 'Austin, TX',
          clientName: 'Client Co.',
          clientContact: '',
          clientAddress: 'Dallas, TX',
          invoiceNumber: 'INV-014',
          issueDate: '2026-10-01',
          dueDate: '2026-10-15',
          taxRate: '0',
          notes:
            'Payment method: Cash App\nSend payment directly to: $your-cashtag\nInclude invoice INV-014 in the payment note.',
          lineItems: [{ id: 'line-1', description: 'Design', quantity: '2', rate: '125.00' }],
        },
        template: 'classic',
        options: { currency: 'USD', discount: '', logoDataUrl: null },
      },
      paymentRequestCents: null,
      paymentRequestKind: null,
    });

    const response = await GET(request(), { params: Promise.resolve({ id: 'invoice-1' }) });

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.draft.clientName).toBe('Client Co.');
    expect(body.draft.clientContact).toBe('billing@example.test');
    expect(body.draft.lineItems).toEqual([
      { id: 'line-1', description: 'Design', quantity: '2', rate: '125.00' },
    ]);
    expect(body.draft.invoiceNumber).toBe('INV-015');
    expect(body.draft.notes).toContain('$wallis35');
    expect(body.draft.notes).toContain('INV-015');
    expect(body.draft.notes).not.toContain('INV-014');
    expect(routeMocks.findFirst).toHaveBeenCalledWith({
      where: { id: 'invoice-1', userId: user.id },
    });
  });

  it('reconstructs older invoices and reports a usable missing-source failure', async () => {
    routeMocks.findFirst.mockResolvedValue({
      id: 'invoice-1',
      userId: user.id,
      senderName: 'PaidQuick Studio',
      clientName: 'Client Co.',
      clientEmail: 'billing@example.test',
      // Database rows always carry these columns (null when unset).
      savedClientId: null,
      language: 'en',
      invoiceNumber: 'INV-014',
      createdAt: new Date('2026-10-01T12:00:00.000Z'),
      documentSpec,
      sourceDraft: null,
      paymentRequestCents: null,
      paymentRequestKind: null,
    });

    const reconstructed = await GET(request(), {
      params: Promise.resolve({ id: 'invoice-1' }),
    });
    expect(reconstructed.status).toBe(200);
    const reconstructedBody = await reconstructed.json();
    expect(reconstructedBody.draft.lineItems).toEqual([
      { id: 'line-1', description: 'Design', quantity: '2', rate: '125.00' },
    ]);
    expect(reconstructedBody.draft.invoiceNumber).toBe('INV-015');

    routeMocks.findFirst.mockResolvedValue(null);
    const missing = await GET(request(), { params: Promise.resolve({ id: 'missing' }) });
    expect(missing.status).toBe(404);
    expect(await missing.json()).toEqual({ error: 'Hosted invoice not found.' });
  });
});
