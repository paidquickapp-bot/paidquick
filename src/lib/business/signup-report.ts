// @polsia:user-owned — private live signup report aggregation.

import 'server-only';

import { getBillingStatus } from '@/lib/business/billing-status';
import { invoiceUsageIdentityForUser } from '@/lib/business/invoice-pdf-usage';
import { marketingConsentState } from '@/lib/business/owner-lead-alert';
import { firstTouchByPerson } from '@/lib/business/product-events-report';
import { getReportExclusionContext } from '@/lib/business/report-exclusions';
import {
  failedSignupBillingLookup,
  filterSignupAccounts,
  type SignupAttribution,
  type SignupBillingDetails,
  signupAttributionFromMetadata,
  signupBillingDetails,
  withNoCardTrial,
} from '@/lib/business/signup-report-rules';
import type { ProductEventName } from '@/lib/contracts/product-events';
import {
  type SignupReport,
  signupReportQuerySchema,
  signupReportSchema,
} from '@/lib/contracts/signup-report';
import { prisma } from '@/lib/db';
import { resolveReportDateRange } from './report-range';

const ACCOUNT_PAGE_SIZE = 20;

type SubscriptionLookup = Awaited<ReturnType<typeof getBillingStatus>>;

function startOfUtcDay(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

function addUtcDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

function startOfUtcMonth(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
}

function addUtcMonths(date: Date, months: number): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + months, 1));
}

async function lookupPlans(users: readonly { id: string; email: string }[], now: Date) {
  const trials = await prisma.proTrial.findMany({
    where: { userId: { in: users.map((user) => user.id) } },
    select: { userId: true, endsAt: true, convertedAt: true },
  });
  const trialByUser = new Map(trials.map((trial) => [trial.userId, trial]));
  const entries = await Promise.all(
    users.map(async (user) => {
      try {
        const status = await getBillingStatus({ email: user.email });
        return [
          user.id,
          withNoCardTrial(signupBillingDetails(status), trialByUser.get(user.id), now),
        ] as const;
      } catch (error) {
        return [user.id, failedSignupBillingLookup(error)] as const;
      }
    }),
  );
  return new Map<string, SignupBillingDetails>(entries);
}

function pageBounds(requestedPage: number, total: number, pageSize: number) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  return { page: Math.min(requestedPage, totalPages), totalPages };
}

function dateWhere(range: ReturnType<typeof resolveReportDateRange>) {
  return range.startAt && range.endExclusive
    ? { createdAt: { gte: range.startAt, lt: range.endExclusive } }
    : undefined;
}

/**
 * First touch per account, with the same rule as Admin > Event analytics "Funnel by source":
 * the browser(s) the account used, then the earliest event with a known source (any date).
 */
async function lookupFirstTouch(
  userIds: readonly string[],
): Promise<Map<string, { source: string; tags: string | null }>> {
  const result = new Map<string, { source: string; tags: string | null }>();
  if (userIds.length === 0) return result;
  const accountEvents = await prisma.productEvent.findMany({
    where: { userId: { in: [...userIds] } },
    select: { eventName: true, visitorId: true, userId: true, metadata: true, occurredAt: true },
  });
  const visitorIds = [
    ...new Set(
      accountEvents.flatMap((event: { visitorId: string | null }) =>
        event.visitorId ? [event.visitorId] : [],
      ),
    ),
  ];
  const visitorEvents =
    visitorIds.length > 0
      ? await prisma.productEvent.findMany({
          where: {
            visitorId: { in: visitorIds },
            userId: null,
            eventName: { in: ['page_view', 'visitor_session_started', 'visitor_seen'] },
            isBotTraffic: false,
          },
          select: {
            eventName: true,
            visitorId: true,
            userId: true,
            metadata: true,
            occurredAt: true,
          },
        })
      : [];
  const events = [...accountEvents, ...visitorEvents].map((event) => ({
    ...event,
    eventName: event.eventName as ProductEventName,
  }));
  const { personOf, touches } = firstTouchByPerson(events);
  for (const userId of userIds) {
    const person = personOf({
      eventName: 'signup',
      visitorId: null,
      userId,
      metadata: null,
      occurredAt: new Date(0),
    });
    const touch = person ? touches.get(person) : undefined;
    if (!touch) continue;
    const tags = [touch.utmSource, touch.utmMedium, touch.utmCampaign].filter(Boolean).join(' / ');
    result.set(userId, { source: touch.source, tags: tags || null });
  }
  return result;
}

export async function getSignupReport(input: unknown, now = new Date()): Promise<SignupReport> {
  const query = signupReportQuerySchema.parse(input);
  const range = resolveReportDateRange({ start: query.start, end: query.end });
  const createdWhere = dateWhere(range);
  const todayStart = startOfUtcDay(now);
  const tomorrowStart = addUtcDays(todayStart, 1);
  const sevenDayStart = addUtcDays(todayStart, -6);
  const monthStart = startOfUtcMonth(now);
  const nextMonthStart = addUtcMonths(monthStart, 1);

  const [allUsers, qaMarkers, exclusionContext] = await Promise.all([
    prisma.user.findMany({
      where: createdWhere,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      select: { id: true, email: true, createdAt: true, emailVerified: true },
    }),
    prisma.qaUserAccount.findMany({ select: { userId: true } }),
    getReportExclusionContext(),
  ]);
  const qaUserIds = new Set(qaMarkers.map((marker) => marker.userId));
  const users = filterSignupAccounts(allUsers, qaUserIds, exclusionContext.emails);

  const [plans, consents, usageRows, attributionEvents] = await Promise.all([
    lookupPlans(users, now),
    prisma.accountMarketingConsent.findMany({
      where: { userId: { in: users.map((user) => user.id) } },
      select: {
        userId: true,
        marketingOptIn: true,
        marketingOptedInAt: true,
        marketingOptedOutAt: true,
      },
    }),
    prisma.invoicePdfUsagePeriod.findMany({
      where: {
        periodKey: `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`,
        identityKey: { in: users.map((user) => invoiceUsageIdentityForUser(user.id)) },
      },
      select: { identityKey: true, generationCount: true },
    }),
    prisma.productEvent.findMany({
      where: {
        userId: { in: users.map((user) => user.id) },
        eventName: { in: ['signup', 'trial_started'] },
      },
      orderBy: { occurredAt: 'asc' },
      select: { userId: true, metadata: true },
    }),
  ]);
  const firstTouchByUser = await lookupFirstTouch(users.map((user) => user.id));
  const consentByUser = new Map(consents.map((consent) => [consent.userId, consent]));
  const usageByIdentity = new Map(usageRows.map((row) => [row.identityKey, row.generationCount]));
  // First signal per account (signup first, then trial_started); a later event only fills gaps.
  const attributionByUser = new Map<string, SignupAttribution>();
  for (const event of attributionEvents) {
    if (!event.userId) continue;
    const next = signupAttributionFromMetadata(event.metadata);
    const current = attributionByUser.get(event.userId);
    if (!current) {
      attributionByUser.set(event.userId, next);
      continue;
    }
    attributionByUser.set(event.userId, {
      source: current.source ?? next.source,
      detail: current.detail ?? next.detail,
    });
  }

  const accountPage = pageBounds(query.page, users.length, ACCOUNT_PAGE_SIZE);
  const accountStart = (accountPage.page - 1) * ACCOUNT_PAGE_SIZE;
  const pageUsers = users.slice(accountStart, accountStart + ACCOUNT_PAGE_SIZE);

  const accountItems = pageUsers.map((user) => {
    const consent = consentByUser.get(user.id);
    const billing = plans.get(user.id) ?? {
      plan: 'unavailable' as const,
      billingPlan: null,
      billingStatusReason: 'Billing lookup did not return a result.',
    };
    return {
      id: user.id,
      email: user.email,
      createdAt: user.createdAt.toISOString(),
      emailVerified: user.emailVerified,
      attributionSource: attributionByUser.get(user.id)?.source ?? null,
      attributionDetail: attributionByUser.get(user.id)?.detail ?? null,
      firstTouchSource: firstTouchByUser.get(user.id)?.source ?? null,
      firstTouchTags: firstTouchByUser.get(user.id)?.tags ?? null,
      plan: billing.plan,
      billingPlan: billing.billingPlan,
      billingStatusReason: billing.billingStatusReason,
      pdfsUsedThisMonth: usageByIdentity.get(invoiceUsageIdentityForUser(user.id)) ?? 0,
      marketingConsent: marketingConsentState({
        marketingOptIn: consent?.marketingOptIn ?? false,
        marketingOptedOutAt: consent?.marketingOptedOutAt ?? null,
      }),
      marketingConsentAt:
        consent?.marketingOptedOutAt?.toISOString() ??
        consent?.marketingOptedInAt?.toISOString() ??
        null,
    };
  });
  const countCreatedBetween = (from: Date, to: Date) =>
    users.filter((user) => user.createdAt >= from && user.createdAt < to).length;
  const planCounts = users.reduce(
    (counts, user) => {
      const plan = plans.get(user.id)?.plan ?? 'unavailable';
      counts[plan] += 1;
      return counts;
    },
    { free: 0, pro_trial: 0, paying_pro: 0, unavailable: 0 },
  );
  const verified = users.filter((user) => user.emailVerified).length;

  return signupReportSchema.parse({
    generatedAt: now.toISOString(),
    period: {
      today: todayStart.toISOString(),
      last7Days: sevenDayStart.toISOString(),
      currentMonth: monthStart.toISOString(),
    },
    range: { start: range.start, end: range.end },
    totals: {
      today: countCreatedBetween(todayStart, tomorrowStart),
      last7Days: countCreatedBetween(sevenDayStart, tomorrowStart),
      currentMonth: countCreatedBetween(monthStart, nextMonthStart),
      allTime: users.length,
      verified,
      unverified: users.length - verified,
      free: planCounts.free,
      proTrial: planCounts.pro_trial,
      payingPro: planCounts.paying_pro,
      billingUnavailable: planCounts.unavailable,
    },
    accounts: {
      page: accountPage.page,
      pageSize: ACCOUNT_PAGE_SIZE,
      total: users.length,
      totalPages: accountPage.totalPages,
      items: accountItems,
    },
  });
}
