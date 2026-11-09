// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => {
  const deleted: string[] = [];
  const model = (name: string) => ({
    deleteMany: vi.fn(async () => {
      deleted.push(name);
      return { count: 1 };
    }),
    updateMany: vi.fn(async () => ({ count: 0 })),
    findMany: vi.fn(async () => [] as unknown[]),
    findUnique: vi.fn(async () => null as unknown),
    count: vi.fn(async () => 0),
    delete: vi.fn(async () => {
      deleted.push(`${name}.delete`);
      return {};
    }),
  });
  const names = [
    'accountMarketingConsent',
    'clientPortal',
    'estimateDepositReport',
    'estimatePayment',
    'estimateCreationRequest',
    'estimate',
    'expense',
    'hostedInvoicePhoto',
    'hostedInvoice',
    'incomeTaxSettings',
    'invoiceBrandingSettings',
    'invoiceDefaults',
    'invoiceManualReminderDelivery',
    'invoiceManualReminderState',
    'invoiceOfflinePayment',
    'invoicePayment',
    'invoicePaymentReport',
    'invoicePaymentSettings',
    'invoicePdfDownload',
    'invoicePdfUsagePeriod',
    'invoiceReminderDelivery',
    'invoiceReminderSettings',
    'jobAttachment',
    'productEvent',
    'recurringInvoiceSchedule',
    'savedClient',
    'savedInvoiceService',
    'proTrial',
    'proTrialScreening',
    'proFirstPayment',
    'proHolidayAnnualRenewalReminder',
    'proHolidayAnnualSubscriber',
    'storeSubscription',
    'storeSubscriptionEvent',
    'referralCode',
    'referralPayoutAccount',
    'referral',
    'qaUserAccount',
    'invoicePaymentInstructions',
    'recurringInvoiceDelivery',
    'referralEarning',
    'user',
  ];
  const prisma: Record<string, unknown> = Object.fromEntries(names.map((n) => [n, model(n)]));
  prisma.$transaction = vi.fn(async (fn: (tx: unknown) => unknown) => fn(prisma));
  return {
    deleted,
    prisma: prisma as Record<string, ReturnType<typeof model>> & {
      $transaction: ReturnType<typeof vi.fn>;
    },
    getSession: vi.fn(),
    billing: vi.fn(),
    sendEmail: vi.fn(async () => ({})),
    deleteObject: vi.fn(async () => undefined),
  };
});

vi.mock('server-only', () => ({}));
vi.mock('next/headers', () => ({ headers: async () => new Headers() }));
vi.mock('@/lib/auth', () => ({ auth: { api: { getSession: mocks.getSession } } }));
vi.mock('@/lib/db', () => ({ prisma: mocks.prisma }));
vi.mock('@/lib/business/billing-status', () => ({ getBillingStatus: mocks.billing }));
vi.mock('@/lib/business/expense-receipts', () => ({ deleteSpacesObject: mocks.deleteObject }));
vi.mock('@/lib/email/delivery', () => ({ sendAcceptedEmail: mocks.sendEmail }));

import { GET, POST } from '@/app/api/account/delete/route';

type MockModel = {
  findMany: ReturnType<typeof vi.fn>;
  findUnique: ReturnType<typeof vi.fn>;
  count: ReturnType<typeof vi.fn>;
  delete: ReturnType<typeof vi.fn>;
};
const db = mocks.prisma as unknown as Record<
  'jobAttachment' | 'user' | 'storeSubscription' | 'referralEarning',
  MockModel
>;

const USER = { id: 'user-1', email: 'pat@example.com', name: 'Pat', role: 'user' };
const post = (body: unknown) =>
  POST(
    new Request('https://www.paidquickapp.com/api/account/delete', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  );

describe('/api/account/delete', () => {
  beforeEach(() => {
    mocks.deleted.length = 0;
    vi.clearAllMocks();
    mocks.getSession.mockResolvedValue({ user: USER });
    mocks.billing.mockResolvedValue({ active: false, status: 'not_found' });
  });

  it('requires a signed-in user', async () => {
    mocks.getSession.mockResolvedValue(null);
    expect((await post({ confirm: 'DELETE' })).status).toBe(401);
    expect(mocks.deleted).toHaveLength(0);
  });

  it('requires the confirmation word', async () => {
    const response = await post({ confirm: 'delete me' });
    expect(response.status).toBe(400);
    expect(mocks.deleted).toHaveLength(0);
  });

  it('deletes the account data and the user, then emails a confirmation', async () => {
    db.jobAttachment.findMany.mockResolvedValueOnce([{ key: 'job-photos/a.jpg' }]);
    const response = await post({ confirm: 'delete' });
    expect(response.status).toBe(200);
    expect(mocks.deleted).toEqual(
      expect.arrayContaining([
        'hostedInvoice',
        'savedClient',
        'estimate',
        'productEvent',
        'user.delete',
      ]),
    );
    expect(mocks.deleted.at(-1)).toBe('user.delete');
    expect(db.user.delete).toHaveBeenCalledWith({ where: { id: 'user-1' } });
    expect(mocks.deleteObject).toHaveBeenCalledWith('job-photos/a.jpg', 'job-photos');
    expect(mocks.sendEmail).toHaveBeenCalledOnce();
  });

  it('refuses while a paid subscription would keep billing', async () => {
    mocks.billing.mockResolvedValue({ active: true, status: 'active', plan: 'Pro' });
    const response = await post({ confirm: 'DELETE' });
    expect(response.status).toBe(409);
    expect((await response.json()).blocker.code).toBe('active_subscription');
    expect(mocks.deleted).toHaveLength(0);
  });

  it('refuses for an app-store subscription and for unpaid referral rewards', async () => {
    db.storeSubscription.findUnique.mockResolvedValueOnce({
      active: true,
      store: 'play_store',
      expiresAt: null,
    });
    let body = await (
      await GET(new Request('https://www.paidquickapp.com/api/account/delete'))
    ).json();
    expect(body.canDelete).toBe(false);
    expect(body.blocker.store).toBe('google_play');

    db.referralEarning.count.mockResolvedValueOnce(2);
    body = await (await GET(new Request('https://www.paidquickapp.com/api/account/delete'))).json();
    expect(body.blocker.code).toBe('referral_balance');
  });

  it('refuses the owner (admin) account and when billing cannot be checked', async () => {
    mocks.getSession.mockResolvedValue({ user: { ...USER, role: 'user,admin' } });
    expect((await post({ confirm: 'DELETE' })).status).toBe(409);

    mocks.getSession.mockResolvedValue({ user: USER });
    mocks.billing.mockRejectedValue(new Error('down'));
    const response = await post({ confirm: 'DELETE' });
    expect((await response.json()).blocker.code).toBe('billing_unavailable');
    expect(mocks.deleted).toHaveLength(0);
  });
});
