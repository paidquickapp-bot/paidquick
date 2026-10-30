// @polsia:user-owned — platform-secret authenticated reconciliation endpoint.
import 'server-only';

import { NextResponse } from 'next/server';
import { reconcileInvoicePayments } from '@/lib/business/invoice-payment-reconciliation';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const expected = process.env.POLSIA_API_KEY;
  const authorization = request.headers.get('authorization');
  if (!expected || authorization !== `Bearer ${expected}`) {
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
