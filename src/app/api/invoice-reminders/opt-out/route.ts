// @polsia:user-owned — token-scoped hosted-invoice reminder opt-out.
import 'server-only';

import { NextResponse } from 'next/server';
import {
  DEFAULT_REMINDER_BODY,
  DEFAULT_REMINDER_SUBJECT,
} from '@/lib/business/invoice-reminder-rules';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

function resultPage(status: number, heading: string, message: string) {
  return new NextResponse(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${heading}</title></head><body style="font-family:system-ui,sans-serif;max-width:36rem;margin:4rem auto;padding:0 1.25rem;color:#202020"><main><h1>${heading}</h1><p>${message}</p></main></body></html>`,
    {
      status,
      headers: {
        'Cache-Control': 'no-store',
        'Content-Type': 'text/html; charset=utf-8',
        'X-Content-Type-Options': 'nosniff',
      },
    },
  );
}

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get('token')?.trim();
  if (!token) return resultPage(400, 'Unable to unsubscribe', 'This reminder link is incomplete.');

  try {
    const invoice = await prisma.hostedInvoice.findUnique({
      where: { token },
      select: { id: true, userId: true },
    });
    if (!invoice) {
      return resultPage(404, 'Unable to unsubscribe', 'This reminder link is no longer available.');
    }

    await prisma.invoiceReminderSettings.upsert({
      where: { invoiceId: invoice.id },
      create: {
        invoiceId: invoice.id,
        userId: invoice.userId,
        paused: false,
        threeDaysBeforeEnabled: true,
        dueDateEnabled: true,
        overdueThreeDaysEnabled: true,
        overdueSevenDaysEnabled: true,
        overdueFourteenDaysEnabled: true,
        subjectTemplate: DEFAULT_REMINDER_SUBJECT,
        bodyTemplate: DEFAULT_REMINDER_BODY,
        unsubscribedAt: new Date(),
      },
      update: { unsubscribedAt: new Date() },
    });

    return resultPage(
      200,
      'Automatic reminders stopped',
      'You will no longer receive automatic reminders for this invoice.',
    );
  } catch {
    return resultPage(
      500,
      'Unable to unsubscribe',
      'We could not update reminder preferences. Please try the link again.',
    );
  }
}
