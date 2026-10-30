// @polsia:user-owned — platform-secret recurring invoice runner.
import 'server-only';

import { NextResponse } from 'next/server';
import { runRecurringInvoices } from '@/lib/business/recurring-invoices';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const expected = process.env.POLSIA_API_KEY;
  if (!expected || request.headers.get('authorization') !== `Bearer ${expected}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    return NextResponse.json(await runRecurringInvoices());
  } catch {
    return NextResponse.json({ error: 'Recurring invoice run failed.' }, { status: 502 });
  }
}
