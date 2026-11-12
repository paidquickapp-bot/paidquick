// @polsia:user-owned — Pro change order removal (drafts only).
import 'server-only';

import { NextResponse } from 'next/server';
import { logApiFailure } from '@/lib/business/api-reliability';
import { deleteChangeOrder } from '@/lib/business/change-order-delivery';
import { requireProAccess } from '@/lib/business/pro-access';

export const dynamic = 'force-dynamic';

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string; changeOrderId: string }> },
) {
  let user: Awaited<ReturnType<typeof requireProAccess>>;
  try {
    user = await requireProAccess(request);
  } catch (response) {
    return response as Response;
  }
  const { id, changeOrderId } = await params;
  try {
    const result = await deleteChangeOrder({ estimateId: id, changeOrderId, userId: user.id });
    if (result.kind === 'missing')
      return NextResponse.json({ error: 'Change order not found.' }, { status: 404 });
    if (result.kind === 'conflict')
      return NextResponse.json(
        { error: 'Only a draft change order can be deleted.' },
        { status: 409 },
      );
    return NextResponse.json({ deleted: true });
  } catch (error) {
    logApiFailure('change-orders.delete', error);
    return NextResponse.json({ error: 'Unable to delete this change order.' }, { status: 500 });
  }
}
