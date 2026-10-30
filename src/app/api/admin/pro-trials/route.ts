// @polsia:user-owned — admin-only Pro trial activity report.
import 'server-only';

import { headers } from 'next/headers';
import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { proTrialReportSchema } from '@/lib/contracts/pro-trial-admin';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (session.user.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const trials = await prisma.proTrial.findMany({ orderBy: { startedAt: 'desc' } });
    const userIds = trials.map((trial) => trial.userId);
    const earliestTrialStart = trials.reduce(
      (earliest, trial) => (trial.startedAt < earliest ? trial.startedAt : earliest),
      trials[0]?.startedAt ?? new Date(),
    );
    const [users, convertedEvents, estimates, invoices] = await Promise.all([
      prisma.user.findMany({ where: { id: { in: userIds } }, select: { id: true, email: true } }),
      prisma.productEvent.findMany({
        where: { userId: { in: userIds }, eventName: 'trial_converted' },
        distinct: ['userId'],
        select: { userId: true, occurredAt: true },
      }),
      prisma.estimate.findMany({
        where: {
          userId: { in: userIds },
          sentAt: { gte: earliestTrialStart },
        },
        select: { userId: true, sentAt: true },
      }),
      prisma.hostedInvoice.findMany({
        where: {
          userId: { in: userIds },
          sentAt: { gte: earliestTrialStart },
        },
        select: { userId: true, sentAt: true },
      }),
    ]);
    const emails = new Map(users.map((user) => [user.id, user.email]));
    const convertedAtByUser = new Map(
      convertedEvents.flatMap((event) =>
        event.userId ? [[event.userId, event.occurredAt] as const] : [],
      ),
    );
    const rows = trials.map((trial) => {
      const eventConversionAt = convertedAtByUser.get(trial.userId);
      const activitySends = [...estimates, ...invoices].filter(
        (item) => item.userId === trial.userId && item.sentAt && item.sentAt >= trial.startedAt,
      ).length;
      const sendCount = Math.max(trial.sendCount, activitySends);
      return {
        id: trial.id,
        email: emails.get(trial.userId) ?? 'Unavailable account',
        startedAt: trial.startedAt.toISOString(),
        endsAt: trial.endsAt.toISOString(),
        sendCount,
        reminderCount: trial.reminderCount,
        convertedAt: trial.convertedAt?.toISOString() ?? eventConversionAt?.toISOString() ?? null,
        reachedSendCap: Boolean(trial.capReachedAt || sendCount >= 10),
      };
    });
    const conversions = rows.filter((row) => row.convertedAt !== null).length;
    const reachedSendCap = rows.filter((row) => row.reachedSendCap).length;
    return NextResponse.json(
      proTrialReportSchema.parse({
        starts: rows.length,
        conversions,
        conversionRatePercent: rows.length ? (conversions / rows.length) * 100 : 0,
        reachedSendCap,
        rows,
      }),
    );
  } catch {
    return NextResponse.json({ error: 'Could not load Pro trial reporting.' }, { status: 500 });
  }
}
