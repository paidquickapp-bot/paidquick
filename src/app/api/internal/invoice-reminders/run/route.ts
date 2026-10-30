// @polsia:user-owned — platform-secret authenticated invoice reminder runner.
import 'server-only';

import { NextResponse } from 'next/server';
import { sendInvoiceReminders } from '@/lib/business/invoice-reminders';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const expected = process.env.POLSIA_API_KEY;
  if (!expected || request.headers.get('authorization') !== `Bearer ${expected}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    return NextResponse.json(await sendInvoiceReminders());
  } catch {
    return NextResponse.json({ error: 'Invoice reminders failed.' }, { status: 502 });
  }
}
