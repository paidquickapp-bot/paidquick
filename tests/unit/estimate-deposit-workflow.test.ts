// @polsia:user-owned — direct estimate deposit report and confirmation coverage.
// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  transaction: vi.fn(),
  estimateFindUnique: vi.fn(),
  estimateFindFirst: vi.fn(),
  reportFindUnique: vi.fn(),
  reportFindFirst: vi.fn(),
  reportCreate: vi.fn(),
  reportUpdateMany: vi.fn(),
  reportFindUniqueOrThrow: vi.fn(),
  settingsFindUnique: vi.fn(),
  userFindUnique: vi.fn(),
  sendEmail: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/db', () => ({
  prisma: {
    $transaction: mocks.transaction,
    estimate: { findUnique: mocks.estimateFindUnique, findFirst: mocks.estimateFindFirst },
    estimateDepositReport: {
      findUnique: mocks.reportFindUnique,
      findFirst: mocks.reportFindFirst,
      create: mocks.reportCreate,
      updateMany: mocks.reportUpdateMany,
      findUniqueOrThrow: mocks.reportFindUniqueOrThrow,
    },
    invoicePaymentSettings: { findUnique: mocks.settingsFindUnique },
    user: { findUnique: mocks.userFindUnique },
  },
}));
vi.mock('@/lib/email/send', () => ({ sendEmail: mocks.sendEmail }));

import {
  confirmEstimateDeposit,
  getEstimateDepositPayment,
  rejectEstimateDeposit,
  reportEstimateDeposit,
} from '@/lib/business/estimate-deposits';

const estimate = {
  id: 'estimate-1',
  userId: 'user-1',
  clientEmail: 'client@example.test',
  clientName: 'Acme Co.',
  senderName: 'North Star Studio',
  estimateNumber: 'EST-1042',
  status: 'accepted',
  depositCents: 5000,
  convertedHostedInvoiceId: null,
  sentAt: new Date('2026-10-15T00:00:00.000Z'),
};

const settings = {
  stripePaymentLink: null,
  zelle: 'zelle@example.test',
  venmo: 'https://venmo.com/u/north-star',
  paypal: 'https://paypal.me/northstar',
  cashApp: '$northstar',
  squarePaymentLink: null,
  bankTransfer: 'Use the bank details on file.',
  check: 'Mail a check to the address on the estimate.',
};

const report = {
  id: 'report-1',
  estimateId: estimate.id,
  userId: estimate.userId,
  ownerEmail: 'owner@example.test',
  clientEmail: estimate.clientEmail,
  reportedAmountCents: 5000,
  method: 'venmo',
  note: 'Reference 1042',
  status: 'reported',
  reportedAt: new Date('2026-10-15T03:00:00.000Z'),
  confirmedAt: null,
};

describe('estimate direct deposit workflow', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.settingsFindUnique.mockResolvedValue(settings);
    mocks.reportFindUnique.mockResolvedValue(null);
    mocks.userFindUnique.mockResolvedValue({ email: 'owner@example.test' });
    mocks.sendEmail.mockResolvedValue(undefined);
  });

  it('projects saved direct payment destinations without a hosted checkout URL', async () => {
    const payment = await getEstimateDepositPayment(estimate);

    expect(payment.methods.map((method) => method.key)).toEqual([
      'paypal',
      'venmo',
      'cashApp',
      'zelle',
      'bankTransfer',
      'check',
    ]);
    expect(payment.methods.every((method) => !method.value.includes('checkout'))).toBe(true);
    expect(payment.report).toBeNull();
  });

  it('persists a pending report only for the fixed deposit and a configured method', async () => {
    const transaction = {
      estimate: { findUnique: mocks.estimateFindUnique },
      estimateDepositReport: { findUnique: mocks.reportFindUnique, create: mocks.reportCreate },
      invoicePaymentSettings: { findUnique: mocks.settingsFindUnique },
      user: { findUnique: mocks.userFindUnique },
    };
    mocks.transaction.mockImplementation(async (callback) => callback(transaction));
    mocks.estimateFindUnique.mockResolvedValue(estimate);
    mocks.reportFindUnique.mockResolvedValue(null);
    mocks.reportCreate.mockResolvedValue(report);

    const result = await reportEstimateDeposit({
      token: 'estimate-token',
      amountCents: 5000,
      method: 'venmo',
      note: ' Reference 1042 ',
    });

    expect(result.kind).toBe('created');
    expect(mocks.reportCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        reportedAmountCents: 5000,
        method: 'venmo',
        note: 'Reference 1042',
      }),
    });
    expect(mocks.sendEmail).toHaveBeenCalledTimes(1);
  });

  it('keeps mismatched deposits and unconfigured methods out of the ledger', async () => {
    const transaction = {
      estimate: { findUnique: mocks.estimateFindUnique },
      estimateDepositReport: { findUnique: mocks.reportFindUnique, create: mocks.reportCreate },
      invoicePaymentSettings: { findUnique: mocks.settingsFindUnique },
      user: { findUnique: mocks.userFindUnique },
    };
    mocks.transaction.mockImplementation(async (callback) => callback(transaction));
    mocks.estimateFindUnique.mockResolvedValue(estimate);
    mocks.reportFindUnique.mockResolvedValue(null);

    const amountResult = await reportEstimateDeposit({
      token: 'estimate-token',
      amountCents: 4900,
      method: 'venmo',
    });
    const methodResult = await reportEstimateDeposit({
      token: 'estimate-token',
      amountCents: 5000,
      method: 'stripePaymentLink',
    });

    expect(amountResult.kind).toBe('invalid-amount');
    expect(methodResult.kind).toBe('invalid-method');
    expect(mocks.reportCreate).not.toHaveBeenCalled();
  });

  it('confirms a pending report once and leaves repeated confirmations idempotent', async () => {
    const confirmed = { ...report, status: 'confirmed', confirmedAt: new Date() };
    mocks.transaction.mockImplementation(async (callback) =>
      callback({
        estimate: { findFirst: mocks.estimateFindFirst },
        estimateDepositReport: {
          findFirst: mocks.reportFindFirst,
          updateMany: mocks.reportUpdateMany,
          findUnique: mocks.reportFindUnique,
          findUniqueOrThrow: mocks.reportFindUniqueOrThrow,
        },
      }),
    );
    mocks.estimateFindFirst.mockResolvedValue(estimate);
    mocks.reportFindFirst.mockResolvedValue(report);
    mocks.reportUpdateMany.mockResolvedValue({ count: 1 });
    mocks.reportFindUniqueOrThrow.mockResolvedValue(confirmed);

    const first = await confirmEstimateDeposit({
      estimateId: estimate.id,
      reportId: report.id,
      userId: estimate.userId,
    });

    expect(first.kind).toBe('confirmed');
    expect(mocks.reportUpdateMany).toHaveBeenCalledWith({
      where: { id: report.id, status: 'reported' },
      data: { status: 'confirmed', confirmedAt: expect.any(Date) },
    });

    mocks.reportFindFirst.mockResolvedValue(confirmed);
    const repeated = await confirmEstimateDeposit({
      estimateId: estimate.id,
      reportId: report.id,
      userId: estimate.userId,
    });
    expect(repeated.kind).toBe('already-confirmed');
  });

  it('rejects a pending report without confirming or settling it', async () => {
    const rejected = { ...report, status: 'rejected' };
    mocks.transaction.mockImplementation(async (callback) =>
      callback({
        estimate: { findFirst: mocks.estimateFindFirst },
        estimateDepositReport: {
          findFirst: mocks.reportFindFirst,
          updateMany: mocks.reportUpdateMany,
          findUniqueOrThrow: mocks.reportFindUniqueOrThrow,
        },
      }),
    );
    mocks.estimateFindFirst.mockResolvedValue(estimate);
    mocks.reportFindFirst.mockResolvedValue(report);
    mocks.reportUpdateMany.mockResolvedValue({ count: 1 });
    mocks.reportFindUniqueOrThrow.mockResolvedValue(rejected);

    const result = await rejectEstimateDeposit({
      estimateId: estimate.id,
      reportId: report.id,
      userId: estimate.userId,
    });

    expect(result).toMatchObject({ kind: 'rejected', report: { status: 'rejected' } });
    expect(mocks.reportUpdateMany).toHaveBeenCalledWith({
      where: { id: report.id, status: 'reported' },
      data: { status: 'rejected' },
    });
  });

  it('does not let an already confirmed deposit be rejected', async () => {
    mocks.transaction.mockImplementation(async (callback) =>
      callback({
        estimate: { findFirst: mocks.estimateFindFirst },
        estimateDepositReport: { findFirst: mocks.reportFindFirst },
      }),
    );
    mocks.estimateFindFirst.mockResolvedValue(estimate);
    mocks.reportFindFirst.mockResolvedValue({ ...report, status: 'confirmed' });

    const result = await rejectEstimateDeposit({
      estimateId: estimate.id,
      reportId: report.id,
      userId: estimate.userId,
    });

    expect(result).toEqual({ kind: 'conflict' });
    expect(mocks.reportUpdateMany).not.toHaveBeenCalled();
  });
});
