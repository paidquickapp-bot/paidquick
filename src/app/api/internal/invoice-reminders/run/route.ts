// @polsia:user-owned — platform-secret authenticated invoice reminder runner.
import 'server-only';

import { NextResponse } from 'next/server';
import { sendInvoiceReminders } from '@/lib/business/invoice-reminders';
import { isAuthorizedCronRequest } from '@/lib/internal-cron';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  if (!isAuthorizedCronRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    return NextResponse.json(await sendInvoiceReminders());
  } catch {
    return NextResponse.json({ error: 'Invoice reminders failed.' }, { status: 502 });
  }
}
