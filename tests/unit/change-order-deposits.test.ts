// @polsia:user-owned — change order deposit reporting and confirmation with a mocked database.
// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  transaction: vi.fn(),
  changeOrderFindUnique: vi.fn(),
  changeOrderFindFirst: vi.fn(),
  estimateFindFirst: vi.fn(),
  userFindUnique: vi.fn(),
  reportFindUnique: vi.fn(),
  reportFindFirst: vi.fn(),
  reportCreate: vi.fn(),
  reportUpdateMany: vi.fn(),
  reportFindUniqueOrThrow: vi.fn(),
  settingsFindUnique: vi.fn(),
  sendAcceptedEmail: vi.fn(),
  client: {} as Record<string, unknown>,
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/db', () => {
  const client = {
    changeOrder: { findUnique: mocks.changeOrderFindUnique, findFirst: mocks.changeOrderFindFirst },
    estimate: { findFirst: mocks.estimateFindFirst },
    user: { findUnique: mocks.userFindUnique },
    changeOrderDepositReport: {
      findUnique: mocks.reportFindUnique,
      findFirst: mocks.reportFindFirst,
      create: mocks.reportCreate,
      updateMany: mocks.reportUpdateMany,
      findUniqueOrThrow: mocks.reportFindUniqueOrThrow,
    },
    invoicePaymentSettings: { findUnique: mocks.settingsFindUnique },
  };
  Object.assign(mocks.client, client);
  return { prisma: { ...client, $transaction: mocks.transaction } };
});
vi.mock('@/lib/email/delivery', () => ({ sendAcceptedEmail: mocks.sendAcceptedEmail }));

import {
  confirmChangeOrderDeposit,
  getChangeOrderDepositPayment,
  rejectChangeOrderDeposit,
  reportChangeOrderDeposit,
} from '@/lib/business/change-order-deposits';

const changeOrder = {
  id: 'co-1',
  userId: 'user-1',
  estimateId: 'est-1',
  number: 'CO-1',
  status: 'approved',
  depositCents: 5_000,
  sentAt: new Date('2026-11-05T00:00:00.000Z'),
};
const estimate = {
  id: 'est-1',
  userId: 'user-1',
  status: 'accepted',
  estimateNumber: 'EST-1001',
  senderName: 'Rivera Remodeling',
  clientName: 'Acme Co.',
  clientEmail: 'client@example.test',
};
const settings = {
  stripePaymentLink: null,
  zelle: 'pay@rivera.test',
  venmo: 'rivera-remodel',
  paypal: null,
  cashApp: null,
  squarePaymentLink: null,
  bankTransfer: null,
  check: null,
};
const report = {
  id: 'cod-1',
  changeOrderId: 'co-1',
  userId: 'user-1',
  reportedAmountCents: 5_000,
  method: 'venmo',
  note: null,
  status: 'reported',
  reportedAt: new Date('2026-11-06T00:00:00.000Z'),
  confirmedAt: null,
};

describe('change order deposits', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.transaction.mockImplementation(async (callback) => callback(mocks.client));
    mocks.changeOrderFindUnique.mockResolvedValue(changeOrder);
    mocks.changeOrderFindFirst.mockResolvedValue(changeOrder);
    mocks.estimateFindFirst.mockResolvedValue(estimate);
    mocks.userFindUnique.mockResolvedValue({ email: 'owner@rivera.test' });
    mocks.reportFindUnique.mockResolvedValue(null);
    mocks.reportFindFirst.mockResolvedValue(report);
    mocks.reportCreate.mockImplementation(async ({ data }) => ({ ...report, ...data }));
    mocks.reportUpdateMany.mockResolvedValue({ count: 1 });
    mocks.reportFindUniqueOrThrow.mockImplementation(async () => ({
      ...report,
      status: 'confirmed',
      confirmedAt: new Date(),
    }));
    mocks.settingsFindUnique.mockResolvedValue(settings);
    mocks.sendAcceptedEmail.mockResolvedValue(undefined);
  });

  it('shows the contractor payment apps for an approved change order deposit', async () => {
    const payment = await getChangeOrderDepositPayment({
      changeOrder,
      estimateNumber: 'EST-1001',
    });
    expect(payment.methods.map((method) => method.key).sort()).toEqual(['venmo', 'zelle']);
    expect(payment.report).toBeNull();
  });

  it('records the client report once and emails the contractor', async () => {
    const result = await reportChangeOrderDeposit({
      token: 'tok',
      amountCents: 5_000,
      method: 'venmo',
      note: ' paid ',
    });
    expect(result).toMatchObject({ kind: 'created', changeOrderNumber: 'CO-1' });
    expect(mocks.reportCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        changeOrderId: 'co-1',
        reportedAmountCents: 5_000,
        method: 'venmo',
        note: 'paid',
        ownerEmail: 'owner@rivera.test',
        clientEmail: 'client@example.test',
      }),
    });
    expect(mocks.sendAcceptedEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'owner@rivera.test',
        subject: 'Deposit reported for change order CO-1 (EST-1001)',
      }),
    );
  });

  it('refuses reports before approval, with a wrong amount or method, or after invoicing', async () => {
    mocks.changeOrderFindUnique.mockResolvedValueOnce({ ...changeOrder, status: 'sent' });
    expect(
      await reportChangeOrderDeposit({ token: 'tok', amountCents: 5_000, method: 'venmo' }),
    ).toMatchObject({ kind: 'conflict' });
    expect(
      await reportChangeOrderDeposit({ token: 'tok', amountCents: 4_000, method: 'venmo' }),
    ).toMatchObject({ kind: 'invalid-amount' });
    expect(
      await reportChangeOrderDeposit({ token: 'tok', amountCents: 5_000, method: 'paypal' }),
    ).toMatchObject({ kind: 'invalid-method' });
    mocks.estimateFindFirst.mockResolvedValueOnce({ ...estimate, status: 'converted' });
    expect(
      await reportChangeOrderDeposit({ token: 'tok', amountCents: 5_000, method: 'venmo' }),
    ).toMatchObject({ kind: 'conflict' });
    expect(mocks.reportCreate).not.toHaveBeenCalled();
    expect(mocks.sendAcceptedEmail).not.toHaveBeenCalled();
  });

  it('returns the existing report instead of creating a second one', async () => {
    mocks.reportFindUnique.mockResolvedValue(report);
    const result = await reportChangeOrderDeposit({
      token: 'tok',
      amountCents: 5_000,
      method: 'venmo',
    });
    expect(result).toMatchObject({ kind: 'existing' });
    expect(mocks.reportCreate).not.toHaveBeenCalled();
  });

  it('lets only the owner confirm a matching reported deposit', async () => {
    const input = {
      estimateId: 'est-1',
      changeOrderId: 'co-1',
      reportId: 'cod-1',
      userId: 'user-1',
    };
    expect(await confirmChangeOrderDeposit(input)).toMatchObject({ kind: 'confirmed' });
    expect(mocks.changeOrderFindFirst).toHaveBeenCalledWith({
      where: { id: 'co-1', estimateId: 'est-1', userId: 'user-1' },
    });

    mocks.changeOrderFindFirst.mockResolvedValueOnce(null);
    expect(await confirmChangeOrderDeposit(input)).toEqual({ kind: 'missing' });

    mocks.reportFindFirst.mockResolvedValueOnce({ ...report, reportedAmountCents: 4_000 });
    expect(await confirmChangeOrderDeposit(input)).toEqual({ kind: 'conflict' });
  });

  it('never marks a confirmed deposit as not received', async () => {
    const input = {
      estimateId: 'est-1',
      changeOrderId: 'co-1',
      reportId: 'cod-1',
      userId: 'user-1',
    };
    mocks.reportFindFirst.mockResolvedValueOnce({ ...report, status: 'confirmed' });
    expect(await rejectChangeOrderDeposit(input)).toEqual({ kind: 'conflict' });
    mocks.reportFindUniqueOrThrow.mockResolvedValueOnce({ ...report, status: 'rejected' });
    expect(await rejectChangeOrderDeposit(input)).toMatchObject({ kind: 'rejected' });
  });
});
