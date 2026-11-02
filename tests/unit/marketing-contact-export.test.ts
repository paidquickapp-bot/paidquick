// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  userFindMany: vi.fn(),
  consentFindMany: vi.fn(),
  guestFindMany: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/db', () => ({
  prisma: {
    user: { findMany: mocks.userFindMany },
    accountMarketingConsent: { findMany: mocks.consentFindMany },
    guestInvoiceSession: { findMany: mocks.guestFindMany },
  },
}));

import { getMarketingContactExport } from '@/lib/business/marketing-contact-export';

describe('marketing contact export', () => {
  beforeEach(() => {
    mocks.userFindMany.mockResolvedValue([
      {
        id: 'account-in',
        email: 'account-in@example.test',
        createdAt: new Date('2026-10-19T00:00:00.000Z'),
      },
      {
        id: 'account-out',
        email: 'account-out@example.test',
        createdAt: new Date('2026-10-19T00:00:00.000Z'),
      },
    ]);
    mocks.consentFindMany.mockResolvedValue([{ userId: 'account-in' }]);
    const guestRows = [
      { email: 'guest-in@example.test', createdAt: new Date('2026-10-19T23:59:59.000Z') },
      { email: 'guest-out@example.test', createdAt: new Date('2026-10-18T23:59:59.000Z') },
    ];
    mocks.guestFindMany.mockImplementation(
      async (args: { where?: { createdAt?: { gte: Date; lt: Date } } }) => {
        const range = args.where?.createdAt;
        return range
          ? guestRows.filter((row) => row.createdAt >= range.gte && row.createdAt < range.lt)
          : guestRows;
      },
    );
  });

  it('exports only affirmative non-unsubscribed contacts at UTC boundaries', async () => {
    const result = await getMarketingContactExport({ start: '2026-10-19', end: '2026-10-19' });
    expect(result.records).toBe(2);
    expect(result.csv).toContain('account-in@example.test');
    expect(result.csv).toContain('guest-in@example.test');
    expect(result.csv).not.toContain('account-out@example.test');
    expect(result.csv).not.toContain('guest-out@example.test');
    expect(result.csv).toContain('account');
    expect(result.csv).toContain('guest');
  });
});
