// @polsia:user-owned — platform-secret authenticated promotional follow-up runner.
import 'server-only';

import { NextResponse } from 'next/server';
import { sendDueGuestInvoiceFollowUps } from '@/lib/business/guest-invoice-follow-up';
import { isAuthorizedCronRequest } from '@/lib/internal-cron';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  if (!isAuthorizedCronRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    return NextResponse.json(await sendDueGuestInvoiceFollowUps());
  } catch {
    return NextResponse.json({ error: 'Invoice lead follow-up run failed.' }, { status: 502 });
  }
}
