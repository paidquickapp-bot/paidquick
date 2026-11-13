// @polsia:user-owned — change order persistence rules with a mocked database.
// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  changeOrderFindUnique: vi.fn(),
  changeOrderFindMany: vi.fn(),
  changeOrderFindFirst: vi.fn(),
  changeOrderUpdateMany: vi.fn(),
  changeOrderDeleteMany: vi.fn(),
  changeOrderCreate: vi.fn(),
  estimateFindFirst: vi.fn(),
  transaction: vi.fn(),
  sendAcceptedEmail: vi.fn(),
  reserveTrialUsage: vi.fn(),
  releaseTrialUsage: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/db', () => ({
  prisma: {
    changeOrder: {
      findUnique: mocks.changeOrderFindUnique,
      findMany: mocks.changeOrderFindMany,
      findFirst: mocks.changeOrderFindFirst,
      updateMany: mocks.changeOrderUpdateMany,
      deleteMany: mocks.changeOrderDeleteMany,
    },
    estimate: { findFirst: mocks.estimateFindFirst },
    $transaction: mocks.transaction,
  },
}));
vi.mock('@/lib/email/delivery', () => ({ sendAcceptedEmail: mocks.sendAcceptedEmail }));
vi.mock('@/lib/business/pro-trial-usage', () => ({
  reserveTrialUsage: mocks.reserveTrialUsage,
  releaseTrialUsage: mocks.releaseTrialUsage,
}));
vi.mock('@/lib/business/saved-client-recipient', () => ({
  resolveSavedClientRecipient: vi.fn(async (input: { snapshotEmail: string }) => ({
    email: input.snapshotEmail,
    savedClientId: null,
    source: 'document_snapshot',
  })),
  SavedClientRecipientUnavailableError: class extends Error {},
}));

import {
  createChangeOrder,
  decideChangeOrder,
  deleteChangeOrder,
  sendChangeOrder,
} from '@/lib/business/change-order-delivery';

const draft = {
  businessName: 'Rivera Remodeling',
  businessContact: '',
  businessAddress: '',
  clientName: 'Acme Co.',
  clientContact: '',
  clientAddress: '',
  invoiceNumber: 'EST-1001',
  issueDate: '2026-11-01',
  dueDate: '2026-11-15',
  taxRate: '0',
  notes: '',
  lineItems: [{ id: 'line-1', description: 'Tile', quantity: '1', rate: '1000.00' }],
};

const estimate = {
  id: 'est-1',
  userId: 'user-1',
  status: 'accepted',
  estimateNumber: 'EST-1001',
  senderName: 'Rivera',
  clientName: 'Acme Co.',
  clientEmail: 'client@example.test',
  savedClientId: null,
  language: 'es',
  draft: { draft, template: 'classic' },
};

const row = {
  id: 'co-1',
  userId: 'user-1',
  estimateId: 'est-1',
  number: 'CO-1',
  language: 'es',
  reason: 'Extra fan',
  lines: [{ description: 'Fan', quantity: 1, rateCents: 20_000 }],
  amountCents: 20_000,
  token: 'tok',
  status: 'sent',
  sentAt: new Date('2026-11-05T00:00:00.000Z'),
  firstViewedAt: null,
  decisionAt: null,
  createdAt: new Date('2026-11-04T00:00:00.000Z'),
};

describe('change order delivery', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.estimateFindFirst.mockResolvedValue(estimate);
    mocks.changeOrderFindUnique.mockResolvedValue(row);
    mocks.changeOrderFindMany.mockResolvedValue([row]);
    mocks.changeOrderUpdateMany.mockResolvedValue({ count: 1 });
    mocks.reserveTrialUsage.mockResolvedValue({ trialId: null, kind: 'send', reserved: false });
  });

  it('approves a sent change order once with a conditional update', async () => {
    const result = await decideChangeOrder('tok', 'approved');
    expect(result).toMatchObject({ kind: 'approved', changeOrderId: 'co-1' });
    expect(mocks.changeOrderUpdateMany).toHaveBeenCalledWith({
      where: { id: 'co-1', status: 'sent' },
      data: { status: 'approved', decisionAt: expect.any(Date) },
    });
  });

  it('reports an existing final decision as already decided', async () => {
    mocks.changeOrderFindUnique.mockResolvedValue({ ...row, status: 'rejected' });
    expect(await decideChangeOrder('tok', 'approved')).toEqual({ kind: 'already' });
    expect(mocks.changeOrderUpdateMany).not.toHaveBeenCalled();
  });

  it('loses a concurrent decision race gracefully', async () => {
    mocks.changeOrderUpdateMany.mockResolvedValue({ count: 0 });
    expect(await decideChangeOrder('tok', 'rejected')).toEqual({ kind: 'already' });
  });

  it('closes decisions once the estimate was invoiced', async () => {
    mocks.estimateFindFirst.mockResolvedValue({ ...estimate, status: 'converted' });
    expect(await decideChangeOrder('tok', 'approved')).toEqual({ kind: 'closed' });
  });

  it('hides unsent drafts from the public link', async () => {
    mocks.changeOrderFindUnique.mockResolvedValue({ ...row, status: 'draft', sentAt: null });
    expect(await decideChangeOrder('tok', 'approved')).toEqual({ kind: 'missing' });
  });

  it('refuses change orders on estimates that are not accepted', async () => {
    mocks.estimateFindFirst.mockResolvedValue({ ...estimate, status: 'sent' });
    const result = await createChangeOrder({
      estimateId: 'est-1',
      userId: 'user-1',
      request: { reason: 'x', lines: [{ description: 'Fan', quantity: 1, rateCents: 100 }] },
    });
    expect(result).toEqual({ kind: 'conflict' });
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it('numbers new change orders per estimate in the estimate language', async () => {
    mocks.changeOrderCreate.mockImplementation(async ({ data }) => ({
      ...row,
      ...data,
      id: 'co-2',
      sentAt: null,
      createdAt: new Date('2026-11-06T00:00:00.000Z'),
    }));
    mocks.transaction.mockImplementation(async (callback) =>
      callback({
        changeOrder: {
          findMany: vi.fn().mockResolvedValue([{ number: 'CO-1' }]),
          create: mocks.changeOrderCreate,
        },
      }),
    );
    const result = await createChangeOrder({
      estimateId: 'est-1',
      userId: 'user-1',
      request: {
        reason: 'Shelf',
        lines: [{ description: 'Shelf', quantity: 2, rateCents: 5_000 }],
      },
    });
    expect(result).toMatchObject({ kind: 'created', item: { number: 'CO-2', status: 'draft' } });
    expect(mocks.changeOrderCreate.mock.calls[0]?.[0].data).toMatchObject({
      number: 'CO-2',
      language: 'es',
      amountCents: 10_000,
      status: 'draft',
    });
  });

  it('stores a valid change order deposit and rejects one above the change', async () => {
    mocks.changeOrderCreate.mockImplementation(async ({ data }) => ({
      ...row,
      ...data,
      id: 'co-2',
      sentAt: null,
      createdAt: new Date('2026-11-06T00:00:00.000Z'),
    }));
    mocks.transaction.mockImplementation(async (callback) =>
      callback({
        changeOrder: {
          findMany: vi.fn().mockResolvedValue([{ number: 'CO-1' }]),
          create: mocks.changeOrderCreate,
        },
      }),
    );
    const created = await createChangeOrder({
      estimateId: 'est-1',
      userId: 'user-1',
      request: {
        reason: 'Shelf',
        lines: [{ description: 'Shelf', quantity: 2, rateCents: 5_000 }],
        depositCents: 4_000,
      },
    });
    expect(created).toMatchObject({
      kind: 'created',
      item: { depositCents: 4_000, depositReport: null },
    });
    expect(mocks.changeOrderCreate.mock.calls[0]?.[0].data).toMatchObject({ depositCents: 4_000 });

    const tooHigh = await createChangeOrder({
      estimateId: 'est-1',
      userId: 'user-1',
      request: {
        reason: 'Shelf',
        lines: [{ description: 'Shelf', quantity: 2, rateCents: 5_000 }],
        depositCents: 10_001,
      },
    });
    expect(tooHigh).toEqual({
      kind: 'invalid',
      message: 'The deposit cannot be more than this change.',
    });

    const onCredit = await createChangeOrder({
      estimateId: 'est-1',
      userId: 'user-1',
      request: {
        reason: 'Remove tile',
        lines: [{ description: 'Tile', quantity: 1, rateCents: -5_000 }],
        depositCents: 1_000,
      },
    });
    expect(onCredit).toMatchObject({ kind: 'invalid' });
  });

  it('mentions the deposit in the client email when one is requested', async () => {
    mocks.changeOrderFindMany.mockResolvedValue([
      { ...row, status: 'draft', sentAt: null, depositCents: 7_500 },
    ]);
    await sendChangeOrder({
      estimateId: 'est-1',
      changeOrderId: 'co-1',
      userId: 'user-1',
      delivery: { delivery: 'email', confirmedRecipient: 'client@example.test' },
    });
    expect(mocks.sendAcceptedEmail.mock.calls[0]?.[0].text).toContain('anticipo de $75.00');
  });

  it('emails the confirmed client in the change order language and marks it sent', async () => {
    mocks.changeOrderFindMany.mockResolvedValue([{ ...row, status: 'draft', sentAt: null }]);
    const result = await sendChangeOrder({
      estimateId: 'est-1',
      changeOrderId: 'co-1',
      userId: 'user-1',
      delivery: { delivery: 'email', confirmedRecipient: 'client@example.test' },
    });
    expect(result).toMatchObject({ kind: 'sent', emailed: true, item: { status: 'sent' } });
    expect(mocks.sendAcceptedEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'client@example.test',
        subject: expect.stringContaining('Orden de cambio CO-1'),
      }),
    );
  });

  it('requires the displayed recipient before emailing', async () => {
    const result = await sendChangeOrder({
      estimateId: 'est-1',
      changeOrderId: 'co-1',
      userId: 'user-1',
      delivery: { delivery: 'email', confirmedRecipient: 'other@example.test' },
    });
    expect(result).toEqual({ kind: 'recipient-changed', recipient: 'client@example.test' });
    expect(mocks.sendAcceptedEmail).not.toHaveBeenCalled();
  });

  it('publishes the share link without email', async () => {
    mocks.changeOrderFindMany.mockResolvedValue([{ ...row, status: 'draft', sentAt: null }]);
    const result = await sendChangeOrder({
      estimateId: 'est-1',
      changeOrderId: 'co-1',
      userId: 'user-1',
      delivery: { delivery: 'link' },
    });
    expect(result).toMatchObject({ kind: 'sent', emailed: false });
    expect(mocks.sendAcceptedEmail).not.toHaveBeenCalled();
  });

  it('deletes drafts only', async () => {
    mocks.changeOrderFindFirst.mockResolvedValue(row);
    expect(
      await deleteChangeOrder({ estimateId: 'est-1', changeOrderId: 'co-1', userId: 'user-1' }),
    ).toEqual({ kind: 'conflict' });
    mocks.changeOrderFindFirst.mockResolvedValue({ ...row, status: 'draft' });
    mocks.changeOrderDeleteMany.mockResolvedValue({ count: 1 });
    expect(
      await deleteChangeOrder({ estimateId: 'est-1', changeOrderId: 'co-1', userId: 'user-1' }),
    ).toEqual({ kind: 'deleted' });
  });
});
