// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  userFindMany: vi.fn(),
  qaUserAccountFindMany: vi.fn(),
  reportEmailExclusionFindMany: vi.fn(),
  productEventFindMany: vi.fn(),
  guestIdentityFindMany: vi.fn(),
  guestSessionFindMany: vi.fn(),
  guestSessionCount: vi.fn(),
  usagePeriodFindMany: vi.fn(),
  downloadFindMany: vi.fn(),
  accountConsentFindMany: vi.fn(),
  proTrialFindMany: vi.fn(),
  getSubscriptionStatus: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/db', () => ({
  prisma: {
    user: { findMany: mocks.userFindMany },
    qaUserAccount: { findMany: mocks.qaUserAccountFindMany },
    reportEmailExclusion: { findMany: mocks.reportEmailExclusionFindMany },
    productEvent: { findMany: mocks.productEventFindMany },
    guestInvoiceIdentity: { findMany: mocks.guestIdentityFindMany },
    guestInvoiceSession: {
      findMany: mocks.guestSessionFindMany,
      count: mocks.guestSessionCount,
    },
    invoicePdfUsagePeriod: { findMany: mocks.usagePeriodFindMany },
    invoicePdfDownload: { findMany: mocks.downloadFindMany },
    accountMarketingConsent: { findMany: mocks.accountConsentFindMany },
    proTrial: { findMany: mocks.proTrialFindMany },
  },
}));
vi.mock('@/lib/stripe-billing/client', () => ({
  getSubscriptionStatus: mocks.getSubscriptionStatus,
}));
vi.mock('@/lib/business/owner-lead-alert', () => ({
  marketingConsentState: ({
    marketingOptIn,
    marketingOptedOutAt,
  }: {
    marketingOptIn: boolean;
    marketingOptedOutAt: Date | null;
  }) => (marketingOptedOutAt ? 'opted_out' : marketingOptIn ? 'opted_in' : 'not_opted_in'),
}));

import { invoiceUsageIdentityForEmail } from '@/lib/business/invoice-pdf-usage';
import { getInvoiceUsageReport } from '@/lib/business/invoice-usage-report';
import { getProductEventReport } from '@/lib/business/product-events';
import { getSignupReport } from '@/lib/business/signup-report';

const now = new Date('2026-10-19T12:00:00.000Z');

describe('admin report aggregations', () => {
  beforeEach(() => {
    mocks.userFindMany.mockReset();
    mocks.qaUserAccountFindMany.mockReset();
    mocks.reportEmailExclusionFindMany
      .mockReset()
      .mockResolvedValue([{ email: '*@example.invalid' }]);
    mocks.productEventFindMany.mockReset().mockResolvedValue([]);
    mocks.guestIdentityFindMany.mockReset();
    mocks.guestSessionFindMany.mockReset();
    mocks.guestSessionCount.mockReset();
    mocks.usagePeriodFindMany.mockReset();
    mocks.downloadFindMany.mockReset();
    mocks.accountConsentFindMany.mockReset();
    mocks.proTrialFindMany.mockReset().mockResolvedValue([]);
    mocks.getSubscriptionStatus.mockReset();

    mocks.userFindMany.mockResolvedValue([]);
    mocks.qaUserAccountFindMany.mockResolvedValue([]);
    mocks.guestIdentityFindMany.mockResolvedValue([]);
    mocks.guestSessionFindMany.mockResolvedValue([]);
    mocks.guestSessionCount.mockResolvedValue(0);
    mocks.usagePeriodFindMany.mockResolvedValue([]);
    mocks.downloadFindMany.mockResolvedValue([]);
    mocks.accountConsentFindMany.mockResolvedValue([]);
  });

  it('uses successful account downloads for signed-in counts and dates without merging guest usage', async () => {
    mocks.userFindMany.mockResolvedValue([
      { id: 'user-1', email: 'free@example.test' },
      { id: 'user-2', email: 'other@example.test' },
    ]);
    mocks.guestIdentityFindMany.mockResolvedValue([{ email: 'Guest@Example.test ' }]);
    mocks.guestSessionFindMany.mockResolvedValue([{ email: 'guest@example.test' }]);
    mocks.usagePeriodFindMany.mockResolvedValue([
      {
        identityKey: 'user:user-1',
        userId: 'user-1',
        generationCount: 0,
        reservedCount: 0,
        lastSuccessfulDownloadAt: null,
      },
      {
        identityKey: invoiceUsageIdentityForEmail('guest@example.test'),
        userId: null,
        generationCount: 1,
        reservedCount: 0,
        lastSuccessfulDownloadAt: new Date('2026-10-18T16:30:00.000Z'),
      },
    ]);
    mocks.downloadFindMany.mockResolvedValue([
      {
        identityKey: 'user:user-1',
        userId: 'user-1',
        guestInvoiceSessionId: null,
        status: 'succeeded',
        reservedAt: new Date('2026-10-17T10:00:00.000Z'),
        completedAt: new Date('2026-10-17T10:00:00.000Z'),
      },
      {
        identityKey: 'user:user-1',
        userId: 'user-1',
        guestInvoiceSessionId: null,
        status: 'succeeded',
        reservedAt: new Date('2026-10-19T11:45:00.000Z'),
        completedAt: new Date('2026-10-19T11:45:00.000Z'),
      },
      {
        identityKey: invoiceUsageIdentityForEmail('guest@example.test'),
        userId: null,
        guestInvoiceSessionId: null,
        status: 'succeeded',
        reservedAt: new Date('2026-10-18T16:30:00.000Z'),
        completedAt: new Date('2026-10-18T16:30:00.000Z'),
      },
    ]);

    const report = await getInvoiceUsageReport(now);
    const account = report.rows.find((row) => row.id === 'user:user-1');
    const guest = report.rows.find((row) => row.id === 'guest:guest@example.test');

    expect(account).toMatchObject({
      email: 'free@example.test',
      identityType: 'signed_in_user',
      used: 2,
      limit: 3,
      lastSuccessfulDownloadAt: '2026-10-19T11:45:00.000Z',
    });
    expect(guest).toMatchObject({
      email: 'guest@example.test',
      identityType: 'guest_email',
      used: 1,
      limit: 3,
      lastSuccessfulDownloadAt: '2026-10-18T16:30:00.000Z',
    });
  });

  it('counts an active no-card Pro trial even though Stripe reports no subscription', async () => {
    mocks.userFindMany.mockResolvedValue([
      { id: 'nocard', email: 'nocard@example.test', createdAt: now, emailVerified: false },
      { id: 'expired', email: 'expired@example.test', createdAt: now, emailVerified: true },
    ]);
    mocks.getSubscriptionStatus.mockResolvedValue({ active: false, status: 'not_found' });
    mocks.proTrialFindMany.mockResolvedValue([
      { userId: 'nocard', endsAt: new Date(now.getTime() + 86_400_000), convertedAt: null },
      { userId: 'expired', endsAt: new Date(now.getTime() - 86_400_000), convertedAt: null },
    ]);

    const report = await getSignupReport({ page: 1 }, now);
    const plans = new Map(report.accounts.items.map((account) => [account.id, account.plan]));

    expect(plans.get('nocard')).toBe('pro_trial');
    expect(plans.get('expired')).toBe('free');
    expect(report.totals.proTrial).toBe(1);
    expect(report.totals.free).toBe(1);
  });

  it('labels no subscription Free while preserving trial, paid, and lookup-failure states', async () => {
    const users = [
      { id: 'free', email: 'free@example.test', createdAt: now, emailVerified: true },
      { id: 'trial', email: 'trial@example.test', createdAt: now, emailVerified: true },
      { id: 'paid', email: 'paid@example.test', createdAt: now, emailVerified: true },
      { id: 'failed', email: 'failed@example.test', createdAt: now, emailVerified: false },
    ];
    mocks.userFindMany.mockResolvedValue(users);
    mocks.getSubscriptionStatus.mockImplementation(async ({ email }: { email: string }) => {
      if (email === 'free@example.test') return { active: false, status: 'not_found' };
      if (email === 'trial@example.test') return { active: true, status: 'trialing' };
      if (email === 'paid@example.test')
        return { active: true, status: 'active', plan: 'Pro Monthly' };
      throw new Error('billing lookup failed');
    });

    const report = await getSignupReport({ page: 1 }, now);
    const plans = new Map(report.accounts.items.map((account) => [account.id, account.plan]));

    expect(plans).toEqual(
      new Map([
        ['free', 'free'],
        ['trial', 'pro_trial'],
        ['paid', 'paying_pro'],
        ['failed', 'unavailable'],
      ]),
    );
    expect(report.totals.free).toBe(1);
    expect(report.totals.proTrial).toBe(1);
    expect(report.totals.payingPro).toBe(1);
    expect(report.totals.billingUnavailable).toBe(1);
    expect(report.accounts.items.find((account) => account.id === 'paid')).toMatchObject({
      billingPlan: 'Pro Monthly',
      billingStatusReason: null,
    });
    expect(
      report.accounts.items.find((account) => account.id === 'failed')?.billingStatusReason,
    ).toBe('Billing lookup failed: billing lookup failed');
  });

  it('excludes marked QA accounts, .invalid signups, and all guest leads from report totals', async () => {
    mocks.userFindMany.mockResolvedValue([
      { id: 'visible', email: 'visible@example.test', createdAt: now, emailVerified: true },
      { id: 'marked-qa', email: 'qa-person@example.test', createdAt: now, emailVerified: true },
      { id: 'invalid', email: 'observed@example.invalid', createdAt: now, emailVerified: true },
    ]);
    mocks.qaUserAccountFindMany.mockResolvedValue([
      { userId: 'marked-qa', email: 'qa-person@example.test' },
    ]);
    mocks.getSubscriptionStatus.mockResolvedValue({ active: false, status: 'not_found' });

    const report = await getSignupReport({ page: 1 }, now);

    expect(report.accounts.items.map((account) => account.email)).toEqual(['visible@example.test']);
    expect(report.accounts.total).toBe(1);
    expect(report.totals.allTime).toBe(1);
    expect(report.totals.today).toBe(1);
    expect(report).not.toHaveProperty('guests');
    expect(mocks.guestSessionFindMany).toHaveBeenCalledOnce();
    expect(mocks.guestSessionCount).not.toHaveBeenCalled();
  });

  it('reconciles PDF-delivered funnel events with owner and QA exclusions in invoice usage', async () => {
    process.env.POLSIA_OWNER_EMAIL = 'owner@example.test';
    const start = '2026-10-01';
    const end = '2026-10-31';
    const completedAt = new Date('2026-10-18T16:30:00.000Z');
    mocks.userFindMany.mockResolvedValue([
      { id: 'owner-user', email: 'owner@example.test' },
      { id: 'customer-user', email: 'customer@example.test' },
    ]);
    mocks.qaUserAccountFindMany.mockResolvedValue([
      { userId: 'qa-user', email: 'qa@example.test' },
    ]);
    mocks.guestIdentityFindMany.mockImplementation((args: { where?: unknown }) =>
      Promise.resolve(
        args.where
          ? [
              { id: 'owner-identity', email: 'owner@example.test' },
              { id: 'qa-identity', email: 'qa@example.test' },
            ]
          : [
              { email: 'owner@example.test' },
              { email: 'qa@example.test' },
              { email: 'customer@example.test' },
            ],
      ),
    );
    mocks.guestSessionFindMany.mockImplementation((args: { where?: unknown }) =>
      Promise.resolve(
        args.where
          ? [
              {
                id: 'owner-session',
                email: 'owner@example.test',
                guestIdentityId: 'owner-identity',
                visitorId: null,
              },
              {
                id: 'qa-session',
                email: 'qa@example.test',
                guestIdentityId: 'qa-identity',
                visitorId: null,
              },
            ]
          : [
              {
                id: 'owner-session',
                email: 'owner@example.test',
                guestIdentityId: 'owner-identity',
                visitorId: null,
              },
              {
                id: 'qa-session',
                email: 'qa@example.test',
                guestIdentityId: 'qa-identity',
                visitorId: null,
              },
              {
                id: 'customer-session',
                email: 'customer@example.test',
                guestIdentityId: 'customer-identity',
                visitorId: null,
              },
            ],
      ),
    );
    mocks.productEventFindMany
      .mockResolvedValueOnce([
        ...['owner-session', 'qa-session', 'customer-session'].map((sessionId) => ({
          eventName: 'pdf_delivered',
          visitorId: null,
          userId: null,
          dedupeKey: `pdf_delivered:${sessionId}`,
          metadata: null,
          isTestTraffic: false,
          isBotTraffic: false,
          occurredAt: completedAt,
        })),
      ])
      .mockResolvedValueOnce([]);
    mocks.downloadFindMany.mockResolvedValue(
      ['owner-session', 'qa-session', 'customer-session'].map((sessionId) => {
        const email =
          sessionId === 'owner-session'
            ? 'owner@example.test'
            : sessionId === 'qa-session'
              ? 'qa@example.test'
              : 'customer@example.test';
        return {
          identityKey: invoiceUsageIdentityForEmail(email),
          userId: null,
          guestInvoiceSessionId: sessionId,
          status: 'succeeded',
          reservedAt: completedAt,
          completedAt,
        };
      }),
    );

    const funnel = await getProductEventReport({ start, end }, now);
    const usage = await getInvoiceUsageReport({ start, end }, now);

    expect(funnel.funnel.find((step) => step.stage === 'pdf_delivered')?.count).toBe(1);
    expect(usage.totals.used).toBe(1);
    expect(usage.rows.map((row) => row.email)).toEqual(['customer@example.test']);
  });
});
