// @polsia:user-owned — cron-route failure signaling regression coverage.

// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const reconciliationMocks = vi.hoisted(() => ({ reconcileInvoicePayments: vi.fn() }));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/business/invoice-payment-reconciliation', () => ({
  reconcileInvoicePayments: reconciliationMocks.reconcileInvoicePayments,
}));

import { POST } from '@/app/api/internal/invoice-payments/reconcile/route';

describe('invoice payment reconciliation cron route', () => {
  beforeEach(() => {
    process.env.POLSIA_API_KEY = 'cron-route-test-key';
    reconciliationMocks.reconcileInvoicePayments.mockReset();
  });

  it('returns a failure when an event fails and preserves the retry cursor', async () => {
    reconciliationMocks.reconcileInvoicePayments.mockResolvedValue({
      processed: 1,
      nextCursor: 41,
      failed: { eventId: 42, message: 'Unexpected payment data.' },
    });

    const response = await POST(
      new Request('http://localhost/api/internal/invoice-payments/reconcile', {
        method: 'POST',
        headers: { authorization: 'Bearer cron-route-test-key' },
      }),
    );

    expect(response.status).toBe(502);
    await expect(response.json()).resolves.toEqual({
      error: 'Payment reconciliation stopped at an event; the failed event will be retried.',
      processed: 1,
      nextCursor: 41,
      failed: { eventId: 42, message: 'Unexpected payment data.' },
    });
  });
});
