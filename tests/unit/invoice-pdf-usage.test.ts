// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({ generationCount: 0, queue: Promise.resolve() }));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/db', () => ({
  prisma: {
    $transaction: vi.fn((callback: (transaction: unknown) => Promise<number>) => {
      const result = state.queue.then(() =>
        callback({
          invoicePdfUsagePeriod: {
            findUnique: async () =>
              state.generationCount === 0
                ? null
                : { id: 'period-1', generationCount: state.generationCount },
            create: async () => {
              state.generationCount = 1;
              return { id: 'period-1' };
            },
            update: async () => {
              state.generationCount += 1;
              return { id: 'period-1' };
            },
          },
        }),
      );
      state.queue = result.then(
        () => undefined,
        () => undefined,
      );
      return result;
    }),
  },
}));

import {
  consumeInvoicePdfUsage,
  invoiceUsageIdentityForUser,
  invoiceUsageMonthKey,
} from '@/lib/business/invoice-pdf-usage';

describe('invoice PDF usage ledger', () => {
  beforeEach(() => {
    state.generationCount = 0;
    state.queue = Promise.resolve();
  });

  it('uses UTC month periods and resets at the month boundary', () => {
    expect(invoiceUsageMonthKey(new Date('2026-10-31T23:59:59.999Z'))).toBe('2026-10');
    expect(invoiceUsageMonthKey(new Date('2026-11-01T00:00:00.000Z'))).toBe('2026-11');
  });

  it('never limits free PDFs and records every download', async () => {
    const attempts = await Promise.allSettled(
      Array.from({ length: 8 }, () =>
        consumeInvoicePdfUsage({ identityKey: invoiceUsageIdentityForUser('user-1') }),
      ),
    );

    expect(attempts.filter((attempt) => attempt.status === 'fulfilled')).toHaveLength(8);
    expect(state.generationCount).toBe(8);
  });
});
