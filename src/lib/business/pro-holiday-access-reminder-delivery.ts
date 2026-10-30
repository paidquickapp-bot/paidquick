// @polsia:user-owned — email delivery for one-time Holiday annual reminders.

import 'server-only';

import { sendAcceptedEmail } from '@/lib/email/delivery';
import { proHolidayAnnualAccessReminderEmail } from '@/lib/email/templates';

export async function sendHolidayAnnualAccessReminder(input: {
  to: string;
  accessEndsAt: Date;
  daysBeforeEnd: 30 | 7;
}): Promise<void> {
  await sendAcceptedEmail({
    to: input.to,
    ...proHolidayAnnualAccessReminderEmail({
      accessEndsAt: input.accessEndsAt,
      daysBeforeEnd: input.daysBeforeEnd,
    }),
  });
}
