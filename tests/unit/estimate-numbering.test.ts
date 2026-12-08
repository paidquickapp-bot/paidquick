// @polsia:user-owned — estimate allocation uses saved account numbering settings.
// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GET as getInvoiceDefaults } from '@/app/api/invoice-defaults/route';
import { invoiceDefaultsResponseSchema } from '@/lib/contracts/invoice-defaults';

const mocks = vi.hoisted(() => ({
  transaction: vi.fn(),
  defaultsUpsert: vi.fn(),
  defaultsUpdate: vi.fn(),
  estimateFindFirst: vi.fn(),
  estimateUpdate: vi.fn(),
  invoicesFindMany: vi.fn(),
  estimatesFindMany: vi.fn(),
  estimateCreate: vi.fn(),
  creationRequestCreate: vi.fn(),
  resolveRecipient: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/db', () => ({
  prisma: {
    $transaction: mocks.transaction,
    invoiceDefaults: { upsert: mocks.defaultsUpsert, update: mocks.defaultsUpdate },
    hostedInvoice: { findMany: mocks.invoicesFindMany },
    estimate: {
      findFirst: mocks.estimateFindFirst,
      findMany: mocks.estimatesFindMany,
      update: mocks.estimateUpdate,
    },
  },
}));
vi.mock('@/lib/require-auth', () => ({ requireAuth: vi.fn(async () => ({ id: 'user-1' })) }));
vi.mock('@/lib/business/saved-client-recipient', () => ({
  resolveSavedClientRecipient: mocks.resolveRecipient,
  resolveSavedClientLanguage: vi.fn(async () => 'en'),
  SavedClientRecipientUnavailableError: class SavedClientRecipientUnavailableError extends Error {},
}));
vi.mock('@/lib/business/pro-trial-usage', () => ({
  releaseTrialUsage: vi.fn(),
  reserveTrialUsage: vi.fn(),
}));
vi.mock('@/lib/business/product-events', () => ({ recordInvoiceCreatedEvent: vi.fn() }));
vi.mock('@/lib/email/delivery', () => ({ sendAcceptedEmail: vi.fn() }));
vi.mock('@/lib/email/templates', () => ({ estimateEmail: vi.fn() }));

import { createEstimate, updateEstimate } from '@/lib/business/estimate-delivery';
import type { InvoiceDraft } from '@/lib/business/invoice';

const defaults = {
  numberPrefix: 'INV',
  nextSequence: 1,
  estimateNumberPrefix: 'EST',
  estimateNextSequence: 1001,
  paymentTermsDays: 14,
  defaultNotes: '',
  timeZone: null,
  lateFeeEnabled: false,
  lateFeeDays: 7,
};

const draft: InvoiceDraft = {
  businessName: 'Sample Studio',
  businessContact: 'owner@example.test',
  businessAddress: 'Austin, TX',
  clientName: 'Sample Client',
  clientContact: 'client@example.test',
  clientAddress: 'Dallas, TX',
  invoiceNumber: 'EST-20261025',
  issueDate: '2026-10-25',
  dueDate: '2026-11-08',
  taxRate: '0',
  notes: 'Thank you.',
  lineItems: [{ id: 'line-1', description: 'Design', quantity: '1', rate: '100.00' }],
};

function setupTransaction() {
  const transactionClient = {
    invoiceDefaults: { upsert: mocks.defaultsUpsert, update: mocks.defaultsUpdate },
    hostedInvoice: { findMany: mocks.invoicesFindMany },
    estimate: { findMany: mocks.estimatesFindMany, create: mocks.estimateCreate },
    estimateCreationRequest: { create: mocks.creationRequestCreate },
  };
  mocks.transaction.mockImplementation(
    async (operation: (transaction: unknown) => Promise<unknown>) => operation(transactionClient),
  );
}

function setupAllocation() {
  mocks.defaultsUpsert.mockResolvedValue(defaults);
  mocks.defaultsUpdate.mockResolvedValue({ ...defaults, estimateNextSequence: 1002 });
  mocks.invoicesFindMany.mockResolvedValue([]);
  mocks.estimatesFindMany.mockResolvedValue([]);
  mocks.estimateCreate.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({
    ...data,
    id: 'estimate-new',
    token: 'estimate-token',
  }));
  mocks.creationRequestCreate.mockResolvedValue({});
  mocks.resolveRecipient.mockResolvedValue({ email: 'client@example.test', savedClientId: null });
  setupTransaction();
}

describe('estimate numbering', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setupAllocation();
    mocks.estimateFindFirst.mockResolvedValue(null);
    mocks.estimateUpdate.mockResolvedValue(null);
  });

  it('starts at the saved prefix and next number without rewriting legacy date numbers', async () => {
    const historical = [{ estimateNumber: 'EST-20261025' }, { estimateNumber: 'EST-20261025' }];
    mocks.estimatesFindMany.mockResolvedValue(historical);

    const result = await createEstimate({
      userId: 'user-1',
      senderName: 'Sample Studio',
      request: {
        draft,
        template: 'classic',
        clientEmail: 'client@example.test',
        depositCents: null,
      },
    });

    expect(result.estimate.estimateNumber).toBe('EST-1001');
    expect((result.estimate.draft as unknown as { draft: InvoiceDraft }).draft.invoiceNumber).toBe(
      'EST-1001',
    );
    expect(
      result.document.documentSpec.meta?.find((item) => item.label === 'Estimate number')?.value,
    ).toBe('EST-1001');
    expect(mocks.defaultsUpdate).toHaveBeenCalledWith({
      where: { userId: 'user-1' },
      data: { estimateNumberPrefix: 'EST', estimateNextSequence: 1002 },
    });
    expect(historical).toEqual([
      { estimateNumber: 'EST-20261025' },
      { estimateNumber: 'EST-20261025' },
    ]);
    expect(mocks.transaction.mock.calls[0]?.[1]).toEqual({ isolationLevel: 'Serializable' });
  });

  it('prefills the next unused estimate number independently from invoices', async () => {
    mocks.defaultsUpsert.mockResolvedValue({ ...defaults, estimateNextSequence: 20261025 });
    mocks.estimatesFindMany.mockResolvedValue(
      Array.from({ length: 11 }, () => ({ estimateNumber: 'EST-20261025' })),
    );
    mocks.invoicesFindMany.mockResolvedValue([]);

    const response = await getInvoiceDefaults(new Request('http://localhost/api/invoice-defaults'));
    const result = invoiceDefaultsResponseSchema.parse(await response.json());

    expect(response.status).toBe(200);
    expect(result.nextNumber).toBe('INV-001');
    expect(result.nextEstimateNumber).toBe('EST-20261026');
    expect(mocks.estimatesFindMany).toHaveBeenCalledWith({
      where: { userId: 'user-1' },
      select: { estimateNumber: true },
    });
  });

  it('allocates consecutive account numbers for consecutive estimate creates', async () => {
    let estimateNextSequence = 1001;
    let estimateIndex = 0;
    const assigned: string[] = [];
    mocks.defaultsUpsert.mockImplementation(async () => ({ ...defaults, estimateNextSequence }));
    mocks.defaultsUpdate.mockImplementation(
      async ({ data }: { data: { estimateNextSequence: number } }) => {
        estimateNextSequence = data.estimateNextSequence;
        return { ...defaults, estimateNextSequence };
      },
    );
    mocks.estimatesFindMany.mockImplementation(async () =>
      assigned.map((estimateNumber) => ({ estimateNumber })),
    );
    mocks.estimateCreate.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => {
      const estimateNumber = data.estimateNumber as string;
      assigned.push(estimateNumber);
      estimateIndex += 1;
      return { ...data, id: `estimate-${estimateIndex}`, token: `token-${estimateIndex}` };
    });

    const create = () =>
      createEstimate({
        userId: 'user-1',
        senderName: 'Sample Studio',
        request: {
          draft,
          template: 'classic',
          clientEmail: 'client@example.test',
          depositCents: null,
        },
      });

    const first = await create();
    const second = await create();

    expect([first.estimate.estimateNumber, second.estimate.estimateNumber]).toEqual([
      'EST-1001',
      'EST-1002',
    ]);
    expect(first.estimate.id).not.toBe(second.estimate.id);
    expect(mocks.estimateCreate).toHaveBeenCalledTimes(2);
  });

  it('advances estimate numbering past existing estimate numbers without reading invoice numbers', async () => {
    mocks.defaultsUpsert.mockResolvedValue({ ...defaults, estimateNextSequence: 1 });
    mocks.estimatesFindMany.mockResolvedValue([
      { estimateNumber: 'EST-001' },
      { estimateNumber: 'EST-004' },
    ]);
    mocks.invoicesFindMany.mockResolvedValue([{ invoiceNumber: 'EST-005' }]);

    const result = await createEstimate({
      userId: 'user-1',
      senderName: 'Sample Studio',
      request: {
        draft,
        template: 'classic',
        clientEmail: 'client@example.test',
        depositCents: null,
      },
    });

    expect(result.estimate.estimateNumber).toBe('EST-005');
    expect(mocks.defaultsUpdate).toHaveBeenCalledWith({
      where: { userId: 'user-1' },
      data: { estimateNumberPrefix: 'EST', estimateNextSequence: 6 },
    });
    expect(mocks.invoicesFindMany).not.toHaveBeenCalled();
  });

  it('preserves an existing estimate number when its details are edited', async () => {
    const existing = {
      id: 'estimate-existing',
      userId: 'user-1',
      status: 'draft',
      estimateNumber: 'EST-20261025',
      senderName: 'Sample Studio',
      clientName: 'Sample Client',
      clientEmail: 'client@example.test',
      savedClientId: null,
      draft: { draft, template: 'classic' },
      documentSpec: {},
      depositCents: null,
    };
    mocks.estimateFindFirst.mockResolvedValue(existing);
    mocks.resolveRecipient.mockResolvedValue({ email: 'client@example.test', savedClientId: null });
    mocks.estimateUpdate.mockImplementation(
      async ({ data }: { data: Record<string, unknown> }) => ({
        ...existing,
        ...data,
      }),
    );

    const result = await updateEstimate({
      id: existing.id,
      userId: existing.userId,
      request: {
        draft: { ...draft, invoiceNumber: 'EST-1001', clientName: 'Updated Client' },
        template: 'classic',
        clientEmail: 'client@example.test',
        depositCents: null,
      },
    });

    expect(result.kind).toBe('updated');
    expect(mocks.estimateUpdate.mock.calls[0]?.[0].data).not.toHaveProperty('estimateNumber');
    expect(mocks.estimateUpdate.mock.calls[0]?.[0].data).toMatchObject({
      clientName: 'Updated Client',
      draft: { draft: { invoiceNumber: 'EST-20261025' } },
    });
  });
});
