// @polsia:user-owned — one-time account trials that do not require checkout.

import 'server-only';

import { Prisma } from '@prisma/client';
import { campaignAttributionMetadata } from '@/lib/business/campaign-attribution';
import { getProTrialEndDate } from '@/lib/business/pro';
import {
  checkTrialEligibility,
  recordRepeatTrialScreening,
} from '@/lib/business/pro-trial-eligibility';
import type { TrialSignalValues } from '@/lib/business/pro-trial-signals';
import {
  getCampaignAttributionFromHeaders,
  getVisitorIdFromHeaders,
  recordProductEvent,
} from '@/lib/business/product-events';
import { getProTrialDaysForUser } from '@/lib/business/referrals';
import { prisma } from '@/lib/db';

export interface ProTrialStartResult {
  trial: Awaited<ReturnType<typeof prisma.proTrial.findUnique>>;
  created: boolean;
  previousTrial: boolean;
  flagged?: boolean;
  disposable?: boolean;
}

export async function getProTrial(userId: string) {
  return prisma.proTrial.findUnique({ where: { userId } });
}

export async function hasPreviousProTrial(userId: string): Promise<boolean> {
  const [trial, event] = await Promise.all([
    prisma.proTrial.findUnique({ where: { userId }, select: { id: true } }),
    prisma.productEvent.findFirst({
      where: { userId, eventName: 'trial_started' },
      select: { id: true },
    }),
  ]);
  return Boolean(trial || event);
}

export async function startProTrialForUser(
  userId: string,
  signals: TrialSignalValues,
  headers?: Headers,
): Promise<ProTrialStartResult> {
  const existing = await getProTrial(userId);
  if (existing) return { trial: existing, created: false, previousTrial: true };

  const priorEvent = await prisma.productEvent.findFirst({
    where: { userId, eventName: 'trial_started' },
    select: { id: true },
  });
  if (priorEvent) return { trial: null, created: false, previousTrial: true };

  const user = await prisma.user.findUnique({ where: { id: userId }, select: { email: true } });
  if (!user) throw new Error('Trial account no longer exists.');
  const eligibility = await checkTrialEligibility({
    email: user.email,
    signals,
    headers,
    userId,
  });
  if (eligibility.status === 'disposable_email') {
    return { trial: null, created: false, previousTrial: false, disposable: true };
  }
  if (eligibility.status === 'repeat_trial') {
    await recordRepeatTrialScreening(userId, eligibility.matchedSignalCount);
    return { trial: null, created: false, previousTrial: false, flagged: true };
  }

  // Per-user trial length: friends who signed up through a referral link get 14 days.
  const trialDays = await getProTrialDaysForUser(userId);
  const startedAt = new Date();
  let trial: Awaited<ReturnType<typeof prisma.proTrial.create>>;
  try {
    trial = await prisma.proTrial.create({
      data: {
        userId,
        startedAt,
        endsAt: getProTrialEndDate(startedAt, trialDays),
        ...eligibility.hashes,
      },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      const raced = await getProTrial(userId);
      if (raced) return { trial: raced, created: false, previousTrial: true };
    }
    throw error;
  }

  const visitorId = getVisitorIdFromHeaders(headers);
  await recordProductEvent(
    {
      event: 'trial_started',
      ...(visitorId ? { visitorId } : {}),
      metadata: {
        status: 'trialing',
        ...campaignAttributionMetadata(getCampaignAttributionFromHeaders(headers)),
      },
    },
    userId,
    { visitorId, userAgent: headers?.get('user-agent') },
  ).catch(() => undefined);

  return { trial, created: true, previousTrial: false };
}
