// @polsia:user-owned — accepted estimate conversion business-rule coverage.
// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  estimateFindFirst: vi.fn(),
  estimateFindUniqueOrThrow: vi.fn(),
  estimateUpdateMany: vi.fn(),
  estimateDepositReportFindFirst: vi.fn(),
  hostedInvoiceCreate: vi.fn(),
  hostedInvoiceFindMany: vi.fn(),
  hostedInvoiceFindUnique: vi.fn(),
  invoicePaymentInstructionsCreate: vi.fn(),
  paymentSettingsFindUnique: vi.fn(),
  defaultsFindUnique: vi.fn(),
  defaultsUpsert: vi.fn(),
  defaultsUpdate: vi.fn(),
  userFindUnique: vi.fn(),
  invoicePaymentReportCreate: vi.fn(),
  savedClientFindFirst: vi.fn(),
  savedClientFindMany: vi.fn(),
  transaction: vi.fn(),
  recordInvoiceCreatedEvent: vi.fn(),
  changeOrderFindMany: vi.fn(),
  changeOrderDepositReportFindMany: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/db', () => ({
  prisma: {
    estimate: {
      findFirst: mocks.estimateFindFirst,
      findUniqueOrThrow: mocks.estimateFindUniqueOrThrow,
      updateMany: mocks.estimateUpdateMany,
    },
    estimateDepositReport: { findFirst: mocks.estimateDepositReportFindFirst },
    user: { findUnique: mocks.userFindUnique },
    hostedInvoice: {
      create: mocks.hostedInvoiceCreate,
      findMany: mocks.hostedInvoiceFindMany,
      findUnique: mocks.hostedInvoiceFindUnique,
    },
    invoicePaymentInstructions: { create: mocks.invoicePaymentInstructionsCreate },
    invoicePaymentReport: { create: mocks.invoicePaymentReportCreate },
    invoicePaymentSettings: { findUnique: mocks.paymentSettingsFindUnique },
    invoiceDefaults: { findUnique: mocks.defaultsFindUnique },
    savedClient: { findFirst: mocks.savedClientFindFirst, findMany: mocks.savedClientFindMany },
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
vi.mock('@/lib/email/delivery', () => ({ sendAcceptedEmail: vi.fn() }));
vi.mock('@/lib/email/templates', () => ({ estimateEmail: vi.fn() }));
vi.mock('@/lib/business/invoice-late-fees', () => ({
  normalizeLateFeePolicy: () => ({ lateFeeEnabled: false, lateFeeDays: 7 }),
}));

import { convertEstimate } from '@/lib/business/estimate-delivery';
import { calculateInvoiceTotals } from '@/lib/business/invoice';

const draft = {
  businessName: 'North Star Studio',
  businessContact: 'owner@example.test',
  businessAddress: 'Austin, TX',
  clientName: 'Acme Co.',
  clientContact: 'billing@example.test',
  clientAddress: 'Dallas, TX',
  invoiceNumber: 'EST-1042',
  issueDate: '2026-10-15',
  dueDate: '2026-10-29',
  taxRate: '8.25',
  notes: 'Thank you.',
  lineItems: [{ id: 'line-1', description: 'Website design', quantity: '2', rate: '125.00' }],
};

const acceptedEstimate = {
  id: 'estimate-1',
  userId: 'user-1',
  status: 'accepted',
  estimateNumber: 'EST-1042',
  senderName: 'William Wallace',
  clientName: 'Acme Co.',
  clientEmail: 'billing@example.test',
  token: 'estimate-token',
  draft: { draft, template: 'classic' },
  documentSpec: { title: 'ESTIMATE', lineItems: [], totalCents: 27000 },
  depositCents: null,
  sentAt: new Date('2026-10-15T00:00:00.000Z'),
  firstViewedAt: null,
  acceptedAt: new Date('2026-10-15T01:00:00.000Z'),
  rejectedAt: null,
  decisionAt: new Date('2026-10-15T01:00:00.000Z'),
  convertedAt: null,
  convertedHostedInvoiceId: null,
  createdAt: new Date('2026-10-15T00:00:00.000Z'),
  updatedAt: new Date('2026-10-15T01:00:00.000Z'),
};

const invoice = {
  id: 'invoice-1',
  token: 'invoice-token',
  userId: 'user-1',
  senderName: 'North Star Studio',
  clientName: 'Acme Co.',
  clientEmail: 'billing@example.test',
  invoiceNumber: 'INV-001',
  documentSpec: { title: 'INVOICE', lineItems: [], totalCents: 35723 },
  sourceDraft: null,
  paymentRequestCents: null,
  paymentRequestKind: null,
  lateFeeEnabled: false,
  lateFeeDays: 7,
  createdAt: new Date('2026-10-15T02:00:00.000Z'),
  sentAt: null,
  firstViewedAt: null,
};

describe('accepted estimate conversion', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.estimateFindFirst.mockResolvedValue(acceptedEstimate);
    mocks.hostedInvoiceFindMany.mockResolvedValue([]);
    mocks.paymentSettingsFindUnique.mockResolvedValue(null);
    mocks.defaultsFindUnique.mockResolvedValue(null);
    mocks.defaultsUpsert.mockResolvedValue({
      userId: 'user-1',
      numberPrefix: 'INV',
      nextSequence: 1,
      estimateNumberPrefix: 'EST',
      estimateNextSequence: 1001,
      paymentTermsDays: 14,
      defaultNotes: '',
      timeZone: null,
      lateFeeEnabled: false,
      lateFeeDays: 7,
    });
    mocks.defaultsUpdate.mockResolvedValue({ nextSequence: 2 });
    mocks.userFindUnique.mockResolvedValue({ email: 'owner@example.test' });
    mocks.estimateDepositReportFindFirst.mockResolvedValue(null);
    mocks.savedClientFindFirst.mockResolvedValue(null);
    mocks.savedClientFindMany.mockResolvedValue([]);
    mocks.hostedInvoiceCreate.mockResolvedValue(invoice);
    mocks.invoicePaymentInstructionsCreate.mockResolvedValue({});
    mocks.estimateUpdateMany.mockResolvedValue({ count: 1 });
    mocks.changeOrderFindMany.mockResolvedValue([]);
    mocks.changeOrderDepositReportFindMany.mockResolvedValue([]);
    mocks.estimateFindUniqueOrThrow.mockResolvedValue({
      ...acceptedEstimate,
      status: 'converted',
      convertedHostedInvoiceId: invoice.id,
    });
    mocks.transaction.mockImplementation(async (callback) =>
      callback({
        invoiceDefaults: { upsert: mocks.defaultsUpsert, update: mocks.defaultsUpdate },
        hostedInvoice: { findMany: mocks.hostedInvoiceFindMany, create: mocks.hostedInvoiceCreate },
        invoicePaymentInstructions: { create: mocks.invoicePaymentInstructionsCreate },
        invoicePaymentReport: { create: mocks.invoicePaymentReportCreate },
        estimateDepositReport: { findFirst: mocks.estimateDepositReportFindFirst },
        user: { findUnique: mocks.userFindUnique },
        changeOrder: { findMany: mocks.changeOrderFindMany },
        changeOrderDepositReport: { findMany: mocks.changeOrderDepositReportFindMany },
        estimate: {
          updateMany: mocks.estimateUpdateMany,
          findUniqueOrThrow: mocks.estimateFindUniqueOrThrow,
        },
      }),
    );
  });

  it('copies client details, line items, and the full total without adding a deposit request', async () => {
    const result = await convertEstimate({
      id: acceptedEstimate.id,
      userId: acceptedEstimate.userId,
    });

    expect(result.kind).toBe('converted');
    const createData = mocks.hostedInvoiceCreate.mock.calls[0]?.[0].data;
    expect(createData).toMatchObject({
      senderName: 'North Star Studio',
      clientName: acceptedEstimate.clientName,
      clientEmail: acceptedEstimate.clientEmail,
      invoiceNumber: 'INV-001',
      documentSpec: expect.objectContaining({
        lineItems: [
          expect.objectContaining({
            description: 'Website design',
            quantity: 2,
            unitAmountCents: 12500,
          }),
        ],
        totalCents: calculateInvoiceTotals(draft).totalCents,
      }),
    });
    expect(createData.documentSpec.meta).toContainEqual({
      label: 'Estimate reference',
      value: 'EST-1042',
    });
    expect(createData.sourceDraft).toMatchObject({
      draft: { invoiceNumber: 'INV-001' },
      estimateReference: 'EST-1042',
    });
    expect(mocks.defaultsUpdate).toHaveBeenCalledWith({
      where: { userId: acceptedEstimate.userId },
      data: { nextSequence: 2 },
    });
    expect(createData).not.toHaveProperty('paymentRequestCents');
    expect(createData).not.toHaveProperty('paymentRequestKind');
    expect(createData.sourceDraft).not.toHaveProperty('paymentRequest');
    expect(mocks.estimateUpdateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ status: 'accepted', convertedHostedInvoiceId: null }),
      }),
    );
  });

  it('adds approved change orders as labelled invoice lines and credits as a discount', async () => {
    mocks.changeOrderFindMany.mockResolvedValue([
      {
        id: 'co-1',
        number: 'CO-1',
        status: 'approved',
        lines: [
          { description: 'Extra page', quantity: 1, rateCents: 10_000 },
          { description: 'Drop logo refresh', quantity: 1, rateCents: -2_000 },
        ],
      },
    ]);

    await convertEstimate({ id: acceptedEstimate.id, userId: acceptedEstimate.userId });

    expect(mocks.changeOrderFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          estimateId: acceptedEstimate.id,
          userId: acceptedEstimate.userId,
          status: 'approved',
        },
      }),
    );
    const createData = mocks.hostedInvoiceCreate.mock.calls[0]?.[0].data;
    const descriptions = createData.documentSpec.lineItems.map(
      (line: { description: string }) => line.description,
    );
    expect(descriptions).toEqual(['Website design', 'Change order CO-1: Extra page', 'Discount']);
    // (25000 + 10000 - 2000) * 1.0825 = 35722.5 -> 35723
    expect(createData.documentSpec.totalCents).toBe(35_723);
    expect(createData.sourceDraft.options.discount).toBe('20.00');
    expect(createData.sourceDraft.draft.notes).toContain('Change order CO-1: Drop logo refresh');
  });

  it('credits a confirmed change order deposit on the new invoice, once', async () => {
    mocks.changeOrderFindMany.mockResolvedValue([
      {
        id: 'co-1',
        number: 'CO-1',
        status: 'approved',
        depositCents: 4000,
        lines: [{ description: 'Extra page', quantity: 1, rateCents: 10_000 }],
      },
      {
        id: 'co-2',
        number: 'CO-2',
        status: 'approved',
        depositCents: 3000,
        lines: [{ description: 'Second page', quantity: 1, rateCents: 8_000 }],
      },
    ]);
    mocks.changeOrderDepositReportFindMany.mockResolvedValue([
      {
        id: 'cod-1',
        changeOrderId: 'co-1',
        reportedAmountCents: 4000,
        method: 'zelle',
        note: null,
        status: 'confirmed',
        reportedAt: new Date('2026-11-10T03:00:00.000Z'),
        confirmedAt: new Date('2026-11-10T04:00:00.000Z'),
      },
      {
        // Amount no longer matches the change order deposit: never credited.
        id: 'cod-2',
        changeOrderId: 'co-2',
        reportedAmountCents: 2500,
        method: 'venmo',
        note: null,
        status: 'confirmed',
        reportedAt: new Date('2026-11-10T03:00:00.000Z'),
        confirmedAt: new Date('2026-11-10T04:00:00.000Z'),
      },
    ]);

    await convertEstimate({ id: acceptedEstimate.id, userId: acceptedEstimate.userId });

    expect(mocks.changeOrderDepositReportFindMany).toHaveBeenCalledWith({
      where: {
        changeOrderId: { in: ['co-1', 'co-2'] },
        userId: acceptedEstimate.userId,
        status: 'confirmed',
      },
    });
    expect(mocks.invoicePaymentReportCreate).toHaveBeenCalledTimes(1);
    expect(mocks.invoicePaymentReportCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        invoiceId: invoice.id,
        reportedAmountCents: 4000,
        method: 'zelle',
        note: 'Change order CO-1 deposit',
        status: 'confirmed',
      }),
    });
  });

  it('does not look up change order deposits when none were requested', async () => {
    mocks.changeOrderFindMany.mockResolvedValue([
      {
        id: 'co-1',
        number: 'CO-1',
        status: 'approved',
        depositCents: null,
        lines: [{ description: 'Extra page', quantity: 1, rateCents: 10_000 }],
      },
    ]);
    await convertEstimate({ id: acceptedEstimate.id, userId: acceptedEstimate.userId });
    expect(mocks.changeOrderDepositReportFindMany).not.toHaveBeenCalled();
  });

  it('rejects non-approved estimates before creating an invoice', async () => {
    mocks.estimateFindFirst.mockResolvedValue({ ...acceptedEstimate, status: 'sent' });

    const result = await convertEstimate({
      id: acceptedEstimate.id,
      userId: acceptedEstimate.userId,
    });

    expect(result).toEqual({ kind: 'conflict' });
    expect(mocks.hostedInvoiceCreate).not.toHaveBeenCalled();
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it('returns the winner invoice when the conditional link update loses a concurrent race', async () => {
    const convertedEstimate = {
      ...acceptedEstimate,
      status: 'converted',
      convertedHostedInvoiceId: invoice.id,
    };
    mocks.estimateUpdateMany.mockResolvedValue({ count: 0 });
    mocks.estimateFindFirst
      .mockResolvedValueOnce(acceptedEstimate)
      .mockResolvedValueOnce(convertedEstimate);
    mocks.hostedInvoiceFindUnique.mockResolvedValue(invoice);

    const result = await convertEstimate({
      id: acceptedEstimate.id,
      userId: acceptedEstimate.userId,
    });

    expect(result).toMatchObject({ kind: 'converted', invoice: { id: invoice.id } });
    expect(mocks.hostedInvoiceFindUnique).toHaveBeenCalledWith({ where: { id: invoice.id } });
    expect(mocks.recordInvoiceCreatedEvent).toHaveBeenCalledWith(
      acceptedEstimate.userId,
      invoice.id,
    );
  });

  it('copies exactly one confirmed estimate deposit into the new invoice ledger', async () => {
    const estimateWithDeposit = { ...acceptedEstimate, depositCents: 5000 };
    const confirmedDeposit = {
      id: 'deposit-report-1',
      estimateId: estimateWithDeposit.id,
      userId: estimateWithDeposit.userId,
      ownerEmail: 'owner@example.test',
      clientEmail: estimateWithDeposit.clientEmail,
      reportedAmountCents: 5000,
      method: 'venmo',
      note: 'Sent from client account',
      status: 'confirmed',
      reportedAt: new Date('2026-10-15T03:00:00.000Z'),
      confirmedAt: new Date('2026-10-15T04:00:00.000Z'),
    };
    mocks.estimateFindFirst.mockResolvedValue(estimateWithDeposit);
    mocks.estimateDepositReportFindFirst.mockResolvedValue(confirmedDeposit);

    const result = await convertEstimate({
      id: estimateWithDeposit.id,
      userId: estimateWithDeposit.userId,
    });

    expect(result.kind).toBe('converted');
    expect(mocks.invoicePaymentReportCreate).toHaveBeenCalledTimes(1);
    expect(mocks.invoicePaymentReportCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        invoiceId: invoice.id,
        reportedAmountCents: 5000,
        method: 'venmo',
        status: 'confirmed',
        confirmedAt: confirmedDeposit.confirmedAt,
      }),
    });
  });

  it('keeps the estimate linked to its saved client for invoice reminders', async () => {
    const estimateWithSavedClient = { ...acceptedEstimate, savedClientId: 'saved-client-1' };
    mocks.estimateFindFirst.mockResolvedValue(estimateWithSavedClient);
    mocks.savedClientFindFirst.mockResolvedValue({
      id: 'saved-client-1',
      email: 'billing@example.test',
    });

    const result = await convertEstimate({
      id: estimateWithSavedClient.id,
      userId: estimateWithSavedClient.userId,
    });

    expect(result.kind).toBe('converted');
    expect(mocks.hostedInvoiceCreate.mock.calls[0]?.[0].data).toMatchObject({
      savedClientId: 'saved-client-1',
      clientEmail: 'billing@example.test',
    });
  });

  it('does not credit an unconfirmed estimate deposit during conversion', async () => {
    const estimateWithDeposit = { ...acceptedEstimate, depositCents: 5000 };
    mocks.estimateFindFirst.mockResolvedValue(estimateWithDeposit);
    mocks.estimateDepositReportFindFirst.mockResolvedValue(null);

    await convertEstimate({ id: estimateWithDeposit.id, userId: estimateWithDeposit.userId });

    expect(mocks.invoicePaymentReportCreate).not.toHaveBeenCalled();
  });

  it('does not credit a rejected estimate deposit during conversion', async () => {
    const estimateWithDeposit = { ...acceptedEstimate, depositCents: 5000 };
    mocks.estimateFindFirst.mockResolvedValue(estimateWithDeposit);
    mocks.estimateDepositReportFindFirst.mockResolvedValue(null);

    await convertEstimate({
      id: estimateWithDeposit.id,
      userId: estimateWithDeposit.userId,
    });

    expect(mocks.invoicePaymentReportCreate).not.toHaveBeenCalled();
    expect(mocks.estimateDepositReportFindFirst).toHaveBeenCalledWith({
      where: expect.objectContaining({ status: 'confirmed' }),
    });
  });
});
