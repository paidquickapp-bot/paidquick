// @polsia:user-owned — invoice reminder delivery orchestration coverage.

// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  findManyInvoices: vi.fn(),
  findSettings: vi.fn(),
  findOwnerDefaults: vi.fn(),
  findHolidayPurchase: vi.fn(),
  findProTrial: vi.fn(),
  findQaAccount: vi.fn(),
  findUser: vi.fn(),
  upsertDelivery: vi.fn(),
  updateManyDelivery: vi.fn(),
  findDelivery: vi.fn(),
  updateDelivery: vi.fn(),
  financials: vi.fn(),
  resolveRecipient: vi.fn(),
  sendAcceptedEmail: vi.fn(),
  invoiceReminderEmail: vi.fn(() => ({
    subject: 'Reminder',
    html: '<p>Reminder</p>',
    text: 'Reminder',
  })),
  recordProductEvent: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/db', () => ({
  prisma: {
    hostedInvoice: { findMany: mocks.findManyInvoices },
    invoiceDefaults: { findUnique: mocks.findOwnerDefaults },
    invoiceReminderSettings: { findUnique: mocks.findSettings },
    proHolidayAnnualPurchase: { findUnique: mocks.findHolidayPurchase },
    proTrial: { findUnique: mocks.findProTrial },
    qaUserAccount: { findUnique: mocks.findQaAccount },
    user: { findUnique: mocks.findUser },
    invoiceReminderDelivery: {
      upsert: mocks.upsertDelivery,
      updateMany: mocks.updateManyDelivery,
      findUnique: mocks.findDelivery,
      update: mocks.updateDelivery,
    },
  },
}));
vi.mock('@/lib/business/hosted-invoice-financials', () => ({
  getHostedInvoiceFinancials: mocks.financials,
}));
vi.mock('@/lib/business/saved-client-recipient', () => ({
  resolveSavedClientRecipient: mocks.resolveRecipient,
}));
vi.mock('@/lib/business/hosted-invoice-delivery', () => ({
  assertInvoicePaymentInstructionsResolved: vi.fn(),
}));
vi.mock('@/lib/business/product-events', () => ({
  recordProductEvent: mocks.recordProductEvent,
}));
vi.mock('@/lib/email/delivery', () => ({
  sendAcceptedEmail: mocks.sendAcceptedEmail,
}));
vi.mock('@/lib/email/templates', () => ({
  invoiceReminderEmail: mocks.invoiceReminderEmail,
}));
vi.mock('@/lib/pdf/schema', () => ({
  documentSpecSchema: {
    safeParse: vi.fn((value: unknown) => ({
      success: true,
      data: value,
    })),
  },
}));

import { sendInvoiceReminders } from '@/lib/business/invoice-reminders';

const now = new Date('2027-01-16T23:59:59.999Z');
const invoice = {
  id: 'invoice-1',
  userId: 'user-1',
  savedClientId: 'saved-client-1',
  token: 'token-1',
  senderName: 'PaidQuick',
  clientName: 'Client',
  clientEmail: 'client@example.test',
  invoiceNumber: 'PQ-1001',
  documentSpec: {
    totalCents: 10000,
    meta: [{ label: 'Due date', value: '2027-01-02' }],
  },
  sentAt: new Date('2026-12-20T12:00:00.000Z'),
};
const enabledSettings = {
  paused: false,
  threeDaysBeforeEnabled: true,
  dueDateEnabled: true,
  overdueThreeDaysEnabled: true,
  overdueSevenDaysEnabled: true,
  overdueFourteenDaysEnabled: true,
  subjectTemplate: 'Reminder {{invoiceNumber}}',
  bodyTemplate: 'Due {{dueDate}}',
};

function financials(paidCents: number) {
  return {
    baseDocument: { notes: [] },
    document: { notes: [], totalCents: 10000 },
    payments: {
      summary: { paidCents, remainingCents: Math.max(10000 - paidCents, 0) },
      instructions: { stripePaymentLink: 'https://pay.example.test' },
    },
    totalCents: 10000,
    currency: 'USD',
  };
}

describe('invoice reminder delivery orchestration', () => {
  let sentKinds = new Set<string>();
  let deliveryRows = new Map<string, { sentAt: Date | null; lockUntil: Date | null }>();

  beforeEach(() => {
    vi.clearAllMocks();
    sentKinds = new Set();
    deliveryRows = new Map();
    mocks.findManyInvoices.mockResolvedValue([invoice]);
    mocks.findSettings.mockResolvedValue(enabledSettings);
    mocks.findOwnerDefaults.mockResolvedValue({ timeZone: null });
    mocks.findHolidayPurchase.mockResolvedValue(null);
    mocks.findProTrial.mockResolvedValue(null);
    mocks.findQaAccount.mockResolvedValue({ kind: 'pro_business' });
    mocks.findUser.mockResolvedValue({ email: 'owner@example.test', emailVerified: true });
    mocks.resolveRecipient.mockResolvedValue({
      email: 'snapshot.client@synthetic.test',
      savedClientId: 'saved-client-1',
      source: 'saved_client',
      snapshotEmail: invoice.clientEmail,
    });
    mocks.upsertDelivery.mockImplementation(
      async ({ where }: { where: { invoiceId_kind: { kind: string } } }) => {
        const kind = where.invoiceId_kind.kind;
        if (!deliveryRows.has(kind)) deliveryRows.set(kind, { sentAt: null, lockUntil: null });
        return deliveryRows.get(kind);
      },
    );
    mocks.updateManyDelivery.mockImplementation(
      async ({ where, data }: { where: { kind: string }; data: { lockUntil: Date } }) => {
        const row = deliveryRows.get(where.kind);
        if (!row || row.sentAt || (row.lockUntil && row.lockUntil > now)) return { count: 0 };
        row.lockUntil = data.lockUntil;
        return { count: 1 };
      },
    );
    mocks.findDelivery.mockImplementation(
      async ({ where }: { where: { invoiceId_kind: { kind: string } } }) => {
        const row = deliveryRows.get(where.invoiceId_kind.kind);
        return row ? { ...row } : null;
      },
    );
    mocks.updateDelivery.mockImplementation(
      async ({
        where,
        data,
      }: {
        where: { invoiceId_kind: { kind: string } };
        data: { sentAt?: Date; lockUntil?: Date | null };
      }) => {
        const row = deliveryRows.get(where.invoiceId_kind.kind);
        if (row) Object.assign(row, data);
        return row;
      },
    );
    mocks.financials.mockResolvedValue(financials(0));
    mocks.sendAcceptedEmail.mockImplementation(async (input: { subject: string }) => {
      const kind = input.subject;
      sentKinds.add(kind);
      return { id: `${kind}-message` };
    });
    mocks.recordProductEvent.mockResolvedValue(undefined);
  });

  it('catches up every due occurrence once and remains idempotent on a repeated run', async () => {
    const first = await sendInvoiceReminders(now);

    expect(first.sent).toBe(5);
    expect(mocks.sendAcceptedEmail).toHaveBeenCalledTimes(5);
    expect(
      new Set([...deliveryRows].filter(([, row]) => row.sentAt).map(([kind]) => kind)).size,
    ).toBe(5);

    const second = await sendInvoiceReminders(now);
    expect(second.sent).toBe(0);
    expect(mocks.sendAcceptedEmail).toHaveBeenCalledTimes(5);
  });

  it('leaves a failed occurrence retryable without duplicating an accepted occurrence', async () => {
    mocks.sendAcceptedEmail
      .mockRejectedValueOnce(new Error('test inbox suppressed'))
      .mockResolvedValueOnce({ id: 'accepted-1' });

    const first = await sendInvoiceReminders(now);
    expect(first.failed).toBe(1);
    expect(first.sent).toBe(4);
    expect(mocks.sendAcceptedEmail).toHaveBeenCalledTimes(5);

    const second = await sendInvoiceReminders(now);
    expect(second.sent).toBe(1);
    expect(mocks.sendAcceptedEmail).toHaveBeenCalledTimes(6);
  });

  it('stops before delivery when fully paid but continues for a partially paid invoice', async () => {
    mocks.financials.mockResolvedValueOnce(financials(10000));
    const paid = await sendInvoiceReminders(now);
    expect(paid.sent).toBe(0);
    expect(mocks.sendAcceptedEmail).not.toHaveBeenCalled();

    mocks.financials.mockResolvedValue(financials(2500));
    const partial = await sendInvoiceReminders(now);
    expect(partial.sent).toBe(5);
  });

  it('sends to the current saved-client email and uses the current remaining balance', async () => {
    mocks.financials.mockResolvedValue(financials(2500));
    mocks.resolveRecipient.mockResolvedValue({
      email: 'current.client@synthetic.test',
      savedClientId: 'saved-client-1',
      source: 'saved_client',
      snapshotEmail: invoice.clientEmail,
    });

    const result = await sendInvoiceReminders(now);

    expect(result.sent).toBe(5);
    expect(mocks.sendAcceptedEmail).toHaveBeenCalledWith(
      expect.objectContaining({ to: 'current.client@synthetic.test' }),
    );
    expect(mocks.sendAcceptedEmail).not.toHaveBeenCalledWith(
      expect.objectContaining({ to: invoice.clientEmail }),
    );
    expect(mocks.invoiceReminderEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        amountCents: 7500,
        hostedUrl: 'https://www.paidquickapp.com/invoice/token-1',
        optOutUrl: 'https://www.paidquickapp.com/api/invoice-reminders/opt-out?token=token-1',
      }),
    );
  });

  it('uses the owner timezone saved in invoice defaults to choose reminder occurrences', async () => {
    mocks.findOwnerDefaults.mockResolvedValue({ timeZone: 'America/Los_Angeles' });

    const result = await sendInvoiceReminders(new Date('2027-01-02T05:30:00.000Z'));

    expect(result.sent).toBe(1);
    expect(mocks.invoiceReminderEmail).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'before_due_3' }),
    );
    expect(mocks.invoiceReminderEmail).not.toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'due' }),
    );
  });

  it('fails the occurrence rather than using a stale snapshot when its saved client is unavailable', async () => {
    mocks.resolveRecipient.mockRejectedValueOnce(
      new Error('The selected saved client is unavailable.'),
    );

    const result = await sendInvoiceReminders(now);

    expect(result.failed).toBe(1);
    expect(result.sent).toBe(4);
    expect(mocks.sendAcceptedEmail).toHaveBeenCalledTimes(4);
    expect(result.errors[0]).toContain('selected saved client is unavailable');
  });

  it('fails the occurrence when the saved-client email is not usable', async () => {
    mocks.resolveRecipient.mockResolvedValue({
      email: 'not-an-email',
      savedClientId: 'saved-client-1',
      source: 'saved_client',
      snapshotEmail: invoice.clientEmail,
    });

    const result = await sendInvoiceReminders(now);

    expect(result.failed).toBe(5);
    expect(mocks.sendAcceptedEmail).not.toHaveBeenCalled();
    expect(result.errors[0]).toContain('does not have a usable email');
  });

  it('does not send when the customer has opted out of automatic reminders', async () => {
    mocks.findSettings.mockResolvedValue({
      ...enabledSettings,
      unsubscribedAt: new Date('2027-01-15T12:00:00.000Z'),
    });

    const result = await sendInvoiceReminders(now);

    expect(result.sent).toBe(0);
    expect(result.skipped).toBe(1);
    expect(mocks.sendAcceptedEmail).not.toHaveBeenCalled();
  });
});
