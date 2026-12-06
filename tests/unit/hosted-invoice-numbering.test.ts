// @polsia:user-owned — hosted invoice number allocation coverage.
// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  paymentSettingsFindUnique: vi.fn(),
  brandingFindUnique: vi.fn(),
  defaultsUpsert: vi.fn(),
  defaultsUpdate: vi.fn(),
  hostedFindMany: vi.fn(),
  estimatesFindMany: vi.fn(),
  hostedCreate: vi.fn(),
  instructionsCreate: vi.fn(),
  onlinePaymentCreate: vi.fn(),
  offlinePaymentCreate: vi.fn(),
  paymentReportCreate: vi.fn(),
  transaction: vi.fn(),
  recordInvoiceCreatedEvent: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/db', () => ({
  prisma: {
    invoicePaymentSettings: { findUnique: mocks.paymentSettingsFindUnique },
    invoiceBrandingSettings: { findUnique: mocks.brandingFindUnique },
    $transaction: mocks.transaction,
  },
}));
vi.mock('@/lib/business/product-events', () => ({
  recordInvoiceCreatedEvent: mocks.recordInvoiceCreatedEvent,
}));
vi.mock('@/lib/business/pro-trial-usage', () => ({
  releaseTrialUsage: vi.fn(),
  reserveTrialUsage: vi.fn(),
}));
vi.mock('@/lib/business/saved-client-recipient', () => ({
  resolveSavedClientLanguage: vi.fn(async () => 'en'),
  resolveSavedClientRecipient: vi.fn(
    async (input: { snapshotEmail: string; savedClientId?: string | null }) => ({
      email: input.snapshotEmail,
      savedClientId: input.savedClientId ?? null,
    }),
  ),
}));
vi.mock('@/lib/email/send', () => ({ sendEmail: vi.fn() }));
vi.mock('@/lib/email/templates', () => ({ invoiceEmail: vi.fn() }));

import { createHostedInvoice } from '@/lib/business/hosted-invoice-delivery';

const defaults = {
  id: 'defaults-1',
  userId: 'user-1',
  numberPrefix: 'PAID',
  nextSequence: 2,
  paymentTermsDays: 14,
  defaultNotes: '',
  lateFeeEnabled: false,
  lateFeeDays: 7,
  createdAt: new Date('2026-10-16T00:00:00.000Z'),
  updatedAt: new Date('2026-10-16T00:00:00.000Z'),
};

const draft = {
  businessName: 'PaidQuick Studio',
  businessContact: 'owner@example.test',
  businessAddress: 'Austin, TX',
  clientName: 'Client Co.',
  clientContact: 'billing@example.test',
  clientAddress: 'Dallas, TX',
  invoiceNumber: 'draft-number',
  issueDate: '2026-10-16',
  dueDate: '2026-10-30',
  taxRate: '0',
  notes: 'Thank you.',
  lineItems: [{ id: 'line-1', description: 'Design', quantity: '1', rate: '100.00' }],
};

function setupTransaction() {
  mocks.transaction.mockImplementation(
    async (operation: (transaction: unknown) => Promise<unknown>) =>
      operation({
        invoiceDefaults: {
          upsert: mocks.defaultsUpsert,
          update: mocks.defaultsUpdate,
        },
        hostedInvoice: {
          findMany: mocks.hostedFindMany,
          create: mocks.hostedCreate,
        },
        estimate: { findMany: mocks.estimatesFindMany },
        invoicePaymentInstructions: { create: mocks.instructionsCreate },
        invoicePayment: { create: mocks.onlinePaymentCreate },
        invoiceOfflinePayment: { create: mocks.offlinePaymentCreate },
        invoicePaymentReport: { create: mocks.paymentReportCreate },
      }),
  );
}

function setupInvoiceCreate() {
  mocks.paymentSettingsFindUnique.mockResolvedValue(null);
  mocks.brandingFindUnique.mockResolvedValue(null);
  mocks.defaultsUpsert.mockResolvedValue(defaults);
  mocks.defaultsUpdate.mockResolvedValue({ ...defaults, nextSequence: 9 });
  mocks.hostedFindMany.mockResolvedValue([
    { invoiceNumber: 'PAID-001' },
    { invoiceNumber: 'PAID-007' },
    { invoiceNumber: 'OTHER-999' },
  ]);
  mocks.estimatesFindMany.mockResolvedValue([]);
  mocks.hostedCreate.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({
    ...data,
    id: 'invoice-1',
    createdAt: new Date('2026-10-16T00:00:00.000Z'),
    sentAt: null,
    firstViewedAt: null,
  }));
  mocks.instructionsCreate.mockResolvedValue({});
  setupTransaction();
}

describe('hosted invoice automatic numbering', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setupInvoiceCreate();
  });

  it('assigns the configured prefix and advances past stale settings and gaps', async () => {
    const result = await createHostedInvoice({
      userId: 'user-1',
      senderName: 'PaidQuick Studio',
      clientEmail: 'billing@example.test',
      draft,
      template: 'classic',
    });

    expect(result.invoice.invoiceNumber).toBe('PAID-008');
    expect(mocks.hostedCreate).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ invoiceNumber: 'PAID-008' }) }),
    );
    expect(mocks.defaultsUpdate).toHaveBeenCalledWith({
      where: { userId: 'user-1' },
      data: { nextSequence: 9 },
    });
  });

  it('keeps historical numbers unchanged while creating a later invoice', async () => {
    const historical = [{ invoiceNumber: 'PAID-001' }, { invoiceNumber: 'PAID-007' }];
    mocks.hostedFindMany.mockResolvedValue(historical);

    await createHostedInvoice({
      userId: 'user-1',
      senderName: 'PaidQuick Studio',
      clientEmail: 'billing@example.test',
      draft,
      template: 'classic',
    });

    expect(historical).toEqual([{ invoiceNumber: 'PAID-001' }, { invoiceNumber: 'PAID-007' }]);
    expect(mocks.hostedCreate.mock.calls[0]?.[0].data.invoiceNumber).toBe('PAID-008');
  });

  it('keeps invoice numbering independent from estimate numbers', async () => {
    mocks.estimatesFindMany.mockResolvedValue([{ estimateNumber: 'PAID-008' }]);
    mocks.defaultsUpdate.mockResolvedValue({ ...defaults, nextSequence: 10 });

    const result = await createHostedInvoice({
      userId: 'user-1',
      senderName: 'PaidQuick Studio',
      clientEmail: 'billing@example.test',
      draft,
      template: 'classic',
    });

    expect(result.invoice.invoiceNumber).toBe('PAID-008');
    expect(mocks.defaultsUpdate).toHaveBeenCalledWith({
      where: { userId: 'user-1' },
      data: { nextSequence: 9 },
    });
    expect(mocks.estimatesFindMany).not.toHaveBeenCalled();
  });

  it('creates a fresh unsent invoice without copying any payment ledger rows', async () => {
    const historical = [{ invoiceNumber: 'PAID-001' }, { invoiceNumber: 'PAID-007' }];
    mocks.hostedFindMany.mockResolvedValue(historical);

    const result = await createHostedInvoice({
      userId: 'user-1',
      senderName: 'PaidQuick Studio',
      clientEmail: 'billing@example.test',
      draft,
      template: 'classic',
    });

    const createdData = mocks.hostedCreate.mock.calls[0]?.[0].data;
    expect(result.invoice.invoiceNumber).toBe('PAID-008');
    expect(createdData).toMatchObject({
      userId: 'user-1',
      invoiceNumber: 'PAID-008',
      paymentRequestCents: null,
      paymentRequestKind: null,
    });
    expect(createdData).not.toHaveProperty('sentAt');
    expect(createdData).not.toHaveProperty('paidAt');
    expect(mocks.onlinePaymentCreate).not.toHaveBeenCalled();
    expect(mocks.offlinePaymentCreate).not.toHaveBeenCalled();
    expect(mocks.paymentReportCreate).not.toHaveBeenCalled();
    expect(historical).toEqual([{ invoiceNumber: 'PAID-001' }, { invoiceNumber: 'PAID-007' }]);
  });

  it('creates separate invoice records with consecutive numbers for repeated draft saves', async () => {
    let nextSequence = 2;
    let createdIndex = 0;
    const invoiceNumbers = ['PAID-001', 'PAID-007'];
    mocks.defaultsUpsert.mockImplementation(async () => ({ ...defaults, nextSequence }));
    mocks.defaultsUpdate.mockImplementation(
      async ({ data }: { data: { nextSequence: number } }) => {
        nextSequence = data.nextSequence;
        return { ...defaults, nextSequence };
      },
    );
    mocks.hostedFindMany.mockImplementation(async () =>
      invoiceNumbers.map((invoiceNumber) => ({ invoiceNumber })),
    );
    mocks.hostedCreate.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => {
      invoiceNumbers.push(data.invoiceNumber as string);
      createdIndex += 1;
      return {
        ...data,
        id: `invoice-${createdIndex}`,
        createdAt: new Date('2026-10-16T00:00:00.000Z'),
        sentAt: null,
        firstViewedAt: null,
      };
    });

    const createDraft = () =>
      createHostedInvoice({
        userId: 'user-1',
        senderName: 'PaidQuick Studio',
        clientEmail: 'billing@example.test',
        draft,
        template: 'classic',
      });
    const first = await createDraft();
    const second = await createDraft();

    expect([first.invoice.invoiceNumber, second.invoice.invoiceNumber]).toEqual([
      'PAID-008',
      'PAID-009',
    ]);
    expect(first.invoice.id).not.toBe(second.invoice.id);
    expect(mocks.hostedCreate).toHaveBeenCalledTimes(2);
  });

  it('retries a serialization conflict before allocating the next number', async () => {
    let attempts = 0;
    mocks.transaction.mockImplementation(
      async (operation: (transaction: unknown) => Promise<unknown>) => {
        attempts += 1;
        if (attempts === 1) throw { code: 'P2034' };
        return operation({
          invoiceDefaults: { upsert: mocks.defaultsUpsert, update: mocks.defaultsUpdate },
          hostedInvoice: { findMany: mocks.hostedFindMany, create: mocks.hostedCreate },
          estimate: { findMany: mocks.estimatesFindMany },
          invoicePaymentInstructions: { create: mocks.instructionsCreate },
        });
      },
    );

    const result = await createHostedInvoice({
      userId: 'user-1',
      senderName: 'PaidQuick Studio',
      clientEmail: 'billing@example.test',
      draft,
      template: 'classic',
    });

    expect(result.invoice.invoiceNumber).toBe('PAID-008');
    expect(attempts).toBe(2);
    expect(mocks.transaction).toHaveBeenCalledTimes(2);
    expect(mocks.transaction.mock.calls[0]?.[1]).toEqual({ isolationLevel: 'Serializable' });
  });
});
