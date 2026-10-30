// @polsia:user-owned — server-side Pro trial screening and signal hashing.

import 'server-only';

import { createHash } from 'node:crypto';
import isDisposable from 'email-disposable';
import {
  isRepeatTrialSignalMatch,
  normalizedTrialSignalValues,
  type TrialSignalHashes,
  type TrialSignalValues,
} from '@/lib/business/pro-trial-signals';
import { getVisitorIdFromHeaders } from '@/lib/business/product-events';
import { prisma } from '@/lib/db';

export const REPEAT_TRIAL_MESSAGE =
  "Looks like you've already had a PaidQuick trial. Pick a plan, or contact us if this is a mistake.";
export const DISPOSABLE_EMAIL_MESSAGE = 'Use a permanent email address to start a PaidQuick trial.';

function hashSignal(value: string | null): string | null {
  return value ? createHash('sha256').update(value).digest('hex') : null;
}

export function hashTrialSignals(input: TrialSignalValues, headers?: Headers): TrialSignalHashes {
  const visitorId = getVisitorIdFromHeaders(headers);
  const browserFallback = visitorId ?? headers?.get('user-agent');
  const normalized = normalizedTrialSignalValues(input, browserFallback);
  return {
    paymentHandleHash: hashSignal(normalized.paymentHandleHash),
    browserHash: hashSignal(normalized.browserHash),
    phoneHash: hashSignal(normalized.phoneHash),
    businessNameHash: hashSignal(normalized.businessNameHash),
  };
}

export async function checkTrialEligibility(input: {
  email: string;
  signals: TrialSignalValues;
  headers?: Headers;
  userId?: string;
}): Promise<{
  status: 'eligible' | 'repeat_trial' | 'disposable_email';
  matchedSignalCount: number;
  hashes: TrialSignalHashes;
}> {
  const hashes = hashTrialSignals(input.signals, input.headers);
  if (isDisposable(input.email)) {
    return { status: 'disposable_email', matchedSignalCount: 0, hashes };
  }

  if (input.userId) {
    const priorScreening = await prisma.proTrialScreening.findUnique({
      where: { userId: input.userId },
      select: { matchedSignalCount: true },
    });
    if (priorScreening) {
      return {
        status: 'repeat_trial',
        matchedSignalCount: priorScreening.matchedSignalCount,
        hashes,
      };
    }
  }

  const priorTrials = await prisma.proTrial.findMany({
    where: input.userId ? { userId: { not: input.userId } } : undefined,
    select: {
      paymentHandleHash: true,
      browserHash: true,
      phoneHash: true,
      businessNameHash: true,
    },
  });
  const matchedSignalCount = priorTrials.reduce((highest, prior) => {
    const count = isRepeatTrialSignalMatch(hashes, prior)
      ? [
          hashes.paymentHandleHash && hashes.paymentHandleHash === prior.paymentHandleHash,
          hashes.browserHash && hashes.browserHash === prior.browserHash,
          hashes.phoneHash && hashes.phoneHash === prior.phoneHash,
          hashes.businessNameHash && hashes.businessNameHash === prior.businessNameHash,
        ].filter(Boolean).length
      : 0;
    return Math.max(highest, count);
  }, 0);

  return {
    status: matchedSignalCount >= 2 ? 'repeat_trial' : 'eligible',
    matchedSignalCount,
    hashes,
  };
}

export async function recordRepeatTrialScreening(userId: string, matchedSignalCount: number) {
  return prisma.proTrialScreening.upsert({
    where: { userId },
    create: { userId, matchedSignalCount },
    update: { matchedSignalCount, flaggedAt: new Date() },
  });
}
