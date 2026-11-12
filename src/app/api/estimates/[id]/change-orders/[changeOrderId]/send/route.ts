// @polsia:user-owned — Pro change order delivery: email the client or publish the share link.
import 'server-only';

import { NextResponse } from 'next/server';
import { logApiFailure } from '@/lib/business/api-reliability';
import { sendChangeOrder } from '@/lib/business/change-order-delivery';
import { requireProAccess } from '@/lib/business/pro-access';
import { TrialUsageError } from '@/lib/business/pro-trial-usage';
import {
  changeOrderSendRequestSchema,
  changeOrderSendResponseSchema,
} from '@/lib/contracts/change-order';

export const dynamic = 'force-dynamic';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string; changeOrderId: string }> },
) {
  let user: Awaited<ReturnType<typeof requireProAccess>>;
  try {
    user = await requireProAccess(request);
  } catch (response) {
    return response as Response;
  }
  const body = await request.json().catch(() => null);
  const parsed = changeOrderSendRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Choose email (with the confirmed recipient) or share link.' },
      { status: 400 },
    );
  }
  const { id, changeOrderId } = await params;
  try {
    const result = await sendChangeOrder({
      estimateId: id,
      changeOrderId,
      userId: user.id,
      delivery: parsed.data,
    });
    if (result.kind === 'missing')
      return NextResponse.json({ error: 'Change order not found.' }, { status: 404 });
    if (result.kind === 'conflict')
      return NextResponse.json(
        { error: 'This change order can no longer be sent.' },
        { status: 409 },
      );
    if (result.kind === 'recipient-changed')
      return NextResponse.json(
        {
          error: 'The saved client email changed. Review the updated recipient before sending.',
          recipient: result.recipient,
        },
        { status: 409 },
      );
    if (result.kind === 'recipient-unavailable')
      return NextResponse.json({ error: result.message }, { status: 409 });
    return NextResponse.json(
      changeOrderSendResponseSchema.parse({ item: result.item, emailed: result.emailed }),
    );
  } catch (error) {
    if (error instanceof TrialUsageError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.status },
      );
    }
    logApiFailure('change-orders.send', error);
    return NextResponse.json(
      { error: 'The change order could not be emailed. It is saved so you can retry.' },
      { status: 502 },
    );
  }
}
