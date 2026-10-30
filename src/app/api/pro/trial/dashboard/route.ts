// @polsia:user-owned — authenticated trial meter and activation checklist.
import 'server-only';

import { NextResponse } from 'next/server';
import {
  countPausedTrialReminders,
  getTrialAccountState,
  pauseTrialReminders,
  resumeTrialReminders,
  TRIAL_REMINDER_LIMIT,
  TRIAL_SEND_LIMIT,
  trialUsageCounts,
} from '@/lib/business/pro-trial-usage';
import { trialDashboardResponseSchema } from '@/lib/contracts/pro-trial';
import { prisma } from '@/lib/db';
import { requireAuth, type SessionUser } from '@/lib/require-auth';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  let user: SessionUser;
  try {
    user = await requireAuth(request);
  } catch (response) {
    return response as Response;
  }

  try {
    const state = await getTrialAccountState(user.id);
    if (state.trial && state.paid) await resumeTrialReminders(user.id);
    if (state.trial && !state.paid && !state.active && state.billingKnown) {
      await pauseTrialReminders(user.id);
    }
    const counts = state.trial
      ? await trialUsageCounts(user.id, state.trial)
      : { sendCount: 0, reminderCount: 0 };
    const [paymentSettings, savedClients, sentEstimates] = await Promise.all([
      prisma.invoicePaymentSettings.findUnique({
        where: { userId: user.id },
        select: {
          stripePaymentLink: true,
          zelle: true,
          venmo: true,
          paypal: true,
          cashApp: true,
          squarePaymentLink: true,
          bankTransfer: true,
          check: true,
        },
      }),
      prisma.savedClient.count({ where: { userId: user.id } }),
      prisma.estimate.count({ where: { userId: user.id, sentAt: { not: null } } }),
    ]);
    const pausedReminders =
      state.trial && !state.active && !state.paid ? await countPausedTrialReminders(user.id) : 0;
    const daysLeft = state.trial
      ? Math.max(0, Math.ceil((state.trial.endsAt.getTime() - Date.now()) / 86_400_000))
      : 0;

    return NextResponse.json(
      trialDashboardResponseSchema.parse({
        trialExists: Boolean(state.trial),
        active: state.active,
        paid: state.paid,
        trialEndsAt: state.trial?.endsAt.toISOString() ?? null,
        daysLeft,
        sendCount: counts.sendCount,
        sendsLeft: Math.max(0, TRIAL_SEND_LIMIT - counts.sendCount),
        reminderCount: counts.reminderCount,
        remindersLeft: Math.max(0, TRIAL_REMINDER_LIMIT - counts.reminderCount),
        pausedReminders,
        checklist: {
          paymentApp: Boolean(
            paymentSettings && Object.values(paymentSettings).some((value) => value?.trim()),
          ),
          client: savedClients > 0,
          estimate: sentEstimates > 0,
        },
      }),
    );
  } catch {
    return NextResponse.json({ error: 'Could not load the trial dashboard.' }, { status: 500 });
  }
}
