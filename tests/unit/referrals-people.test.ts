// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createFakeDb, type FakeDb } from './referrals-fake-db';

const state = vi.hoisted(() => ({ db: null as unknown as FakeDb }));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/db', () => ({
  get prisma() {
    return state.db;
  },
}));

import { getReferredPeople, maskReferredName } from '@/lib/business/referrals-people';

const NOW = new Date('2026-11-01T12:00:00Z');
const daysAgo = (days: number) => new Date(NOW.getTime() - days * 24 * 60 * 60 * 1000);

async function addPerson(
  id: string,
  name: string,
  referrer = 'referrer-1',
): Promise<{ referralId: string }> {
  await state.db.user.create({ data: { id, name, email: `${id}@example.com` } });
  const referral = await state.db.referral.create({
    data: {
      referrerUserId: referrer,
      referredUserId: id,
      codeId: 'code-1',
      createdAt: daysAgo(40),
    },
  });
  return { referralId: referral.id };
}

async function addEarning(
  referralId: string,
  referredUserId: string,
  kind: string,
  amountCents: number,
  occurredAt: Date,
  status = 'pending',
) {
  await state.db.referralEarning.create({
    data: {
      referralId,
      referrerUserId: 'referrer-1',
      referredUserId,
      stripeEventId: `evt-${referredUserId}-${occurredAt.getTime()}-${kind}`,
      kind,
      amountCents,
      status,
      occurredAt,
    },
  });
}

describe('getReferredPeople', () => {
  beforeEach(() => {
    state.db = createFakeDb();
  });

  it('lists each referred account with its plan status and earnings', async () => {
    const monthly = await addPerson('u-monthly', 'Maria Gonzalez');
    await addEarning(monthly.referralId, 'u-monthly', 'monthly', 200, daysAgo(40));
    await addEarning(monthly.referralId, 'u-monthly', 'monthly', 200, daysAgo(10));

    const yearly = await addPerson('u-yearly', 'Jose Ramirez');
    await addEarning(yearly.referralId, 'u-yearly', 'yearly', 1000, daysAgo(100));

    await addPerson('u-trial', 'Ana Lopez');
    await state.db.proTrial.create({
      data: { userId: 'u-trial', startedAt: daysAgo(3), endsAt: daysAgo(-11), convertedAt: null },
    });

    const stopped = await addPerson('u-stopped', 'Luis Perez');
    await addEarning(stopped.referralId, 'u-stopped', 'monthly', 200, daysAgo(60));

    const refunded = await addPerson('u-refunded', 'Rosa Diaz');
    await addEarning(refunded.referralId, 'u-refunded', 'monthly', 200, daysAgo(5), 'voided');

    await addPerson('u-free', 'Carlos');
    await addPerson('u-other', 'Not Mine', 'referrer-2');

    const people = await getReferredPeople(['referrer-1'], NOW);
    const byId = Object.fromEntries(people.map((person) => [person.referredUserId, person]));

    expect(people).toHaveLength(6);
    expect(byId['u-monthly']).toMatchObject({ status: 'paying_monthly', earnedCents: 400 });
    expect(byId['u-yearly']).toMatchObject({ status: 'paying_yearly', earnedCents: 1000 });
    expect(byId['u-trial']).toMatchObject({ status: 'trial', earnedCents: 0 });
    expect(byId['u-trial']?.trialEndsAt).toEqual(daysAgo(-11));
    expect(byId['u-stopped']).toMatchObject({ status: 'stopped', earnedCents: 200 });
    expect(byId['u-refunded']).toMatchObject({ status: 'free', earnedCents: 0 });
    expect(byId['u-free']).toMatchObject({ status: 'free', name: 'Carlos' });
    expect(byId['u-other']).toBeUndefined();
  });

  it('returns everyone when no referrer is given (admin view)', async () => {
    await addPerson('a', 'A One');
    await addPerson('b', 'B Two', 'referrer-2');
    expect(await getReferredPeople(undefined, NOW)).toHaveLength(2);
  });
});

describe('maskReferredName', () => {
  it('shows first name and last initial', () => {
    expect(maskReferredName('maria del carmen gonzalez', 'x@y.com')).toBe('Maria G.');
    expect(maskReferredName('  Jose  ', 'x@y.com')).toBe('Jose');
  });

  it('falls back to a masked email when there is no name', () => {
    expect(maskReferredName('', 'william@gmail.com')).toBe('w•••@gmail.com');
    expect(maskReferredName('', '')).toBe('PaidQuick member');
  });
});
