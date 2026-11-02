// @polsia:user-owned — synthetic customer opt-out route coverage.

// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  findInvoice: vi.fn(),
  upsertSettings: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/db', () => ({
  prisma: {
    hostedInvoice: { findUnique: mocks.findInvoice },
    invoiceReminderSettings: { upsert: mocks.upsertSettings },
  },
}));

import { GET } from '@/app/api/invoice-reminders/opt-out/route';

describe('invoice reminder customer opt-out', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.findInvoice.mockResolvedValue({ id: 'synthetic-invoice', userId: 'synthetic-owner' });
    mocks.upsertSettings.mockResolvedValue({});
  });

  it('records an invoice-scoped opt-out and returns a confirmation page', async () => {
    const response = await GET(
      new Request(
        'https://www.paidquickapp.com/api/invoice-reminders/opt-out?token=synthetic-token',
      ),
    );

    expect(response.status).toBe(200);
    expect(await response.text()).toContain('You will no longer receive automatic reminders');
    expect(mocks.findInvoice).toHaveBeenCalledWith({
      where: { token: 'synthetic-token' },
      select: { id: true, userId: true },
    });
    expect(mocks.upsertSettings).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { invoiceId: 'synthetic-invoice' },
        create: expect.objectContaining({
          invoiceId: 'synthetic-invoice',
          userId: 'synthetic-owner',
          unsubscribedAt: expect.any(Date),
        }),
        update: { unsubscribedAt: expect.any(Date) },
      }),
    );
  });

  it('does not create settings for an unknown token', async () => {
    mocks.findInvoice.mockResolvedValue(null);

    const response = await GET(
      new Request('https://www.paidquickapp.com/api/invoice-reminders/opt-out?token=unknown'),
    );

    expect(response.status).toBe(404);
    expect(mocks.upsertSettings).not.toHaveBeenCalled();
  });
});
