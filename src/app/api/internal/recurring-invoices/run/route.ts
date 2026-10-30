// @polsia:user-owned — platform-secret recurring invoice runner.
import 'server-only';

import { NextResponse } from 'next/server';
import { runRecurringInvoices } from '@/lib/business/recurring-invoices';
import { isAuthorizedCronRequest } from '@/lib/internal-cron';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  if (!isAuthorizedCronRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    return NextResponse.json(await runRecurringInvoices());
  } catch {
    return NextResponse.json({ error: 'Recurring invoice run failed.' }, { status: 502 });
  }
}
