// @polsia:user-owned — synthetic automatic reminder history API coverage.

// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  findInvoice: vi.fn(),
  findSettings: vi.fn(),
  findDeliveries: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/db', () => ({
  prisma: {
    hostedInvoice: { findFirst: mocks.findInvoice },
    invoiceReminderSettings: { findUnique: mocks.findSettings },
    invoiceReminderDelivery: { findMany: mocks.findDeliveries },
  },
}));
vi.mock('@/lib/business/pro-access', () => ({
  requireProAccess: vi.fn(async () => ({ id: 'synthetic-owner' })),
}));
vi.mock('@/lib/business/invoice-reminders', () => ({
  getDefaultInvoiceReminderSettings: vi.fn(() => ({
    paused: false,
    threeDaysBeforeEnabled: true,
    dueDateEnabled: true,
    overdueThreeDaysEnabled: true,
    overdueSevenDaysEnabled: true,
    overdueFourteenDaysEnabled: true,
    subjectTemplate: 'Reminder {{invoiceNumber}}',
    bodyTemplate: 'Please review {{amount}}.',
  })),
}));
vi.mock('@/lib/pdf/schema', () => ({
  documentSpecSchema: {
    safeParse: vi.fn((value: unknown) => ({ success: true, data: value })),
  },
}));

import { GET } from '@/app/api/invoices/[id]/reminders/route';

describe('invoice automatic reminder history API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.findInvoice.mockResolvedValue({
      id: 'synthetic-invoice',
      userId: 'synthetic-owner',
      documentSpec: {
        totalCents: 10000,
        meta: [{ label: 'Due date', value: '2027-01-02' }],
      },
    });
    mocks.findSettings.mockResolvedValue(null);
    mocks.findDeliveries.mockResolvedValue([
      {
        kind: 'due',
        targetDate: '2027-01-02',
        sentAt: new Date('2027-01-02T13:15:00.000Z'),
        attemptedAt: new Date('2027-01-02T13:14:00.000Z'),
        attemptCount: 1,
        lastError: null,
      },
    ]);
  });

  it('returns the recorded successful send and timestamp in the invoice history payload', async () => {
    const response = await GET(
      new Request('https://www.paidquickapp.com/api/invoices/synthetic/reminders'),
      {
        params: Promise.resolve({ id: 'synthetic-invoice' }),
      },
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.deliveries).toContainEqual(
      expect.objectContaining({
        kind: 'due',
        targetDate: '2027-01-02',
        sentAt: '2027-01-02T13:15:00.000Z',
      }),
    );
    expect(body.lastSentAt).toBe('2027-01-02T13:15:00.000Z');
  });
});
