// @polsia:user-owned — platform-secret authenticated reconciliation endpoint.
import 'server-only';

import { NextResponse } from 'next/server';
import { reconcileInvoicePayments } from '@/lib/business/invoice-payment-reconciliation';
import { isAuthorizedCronRequest } from '@/lib/internal-cron';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  if (!isAuthorizedCronRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const result = await reconcileInvoicePayments();
    if (result.failed) {
      return NextResponse.json(
        {
          error: 'Payment reconciliation stopped at an event; the failed event will be retried.',
          processed: result.processed,
          nextCursor: result.nextCursor,
          failed: result.failed,
        },
        { status: 502 },
      );
    }
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: 'Payment reconciliation failed.' }, { status: 502 });
  }
}
