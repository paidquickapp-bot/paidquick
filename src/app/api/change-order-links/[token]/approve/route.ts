// @polsia:user-owned — public account-free change order approval REST API.
import 'server-only';

import { NextResponse } from 'next/server';
import { logApiFailure } from '@/lib/business/api-reliability';
import { decideChangeOrder } from '@/lib/business/change-order-delivery';
import { changeOrderDecisionResponseSchema } from '@/lib/contracts/change-order';

export const dynamic = 'force-dynamic';

export async function POST(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  try {
    const result = await decideChangeOrder(token, 'approved');
    if (result.kind === 'missing')
      return NextResponse.json({ error: 'Change order not found.' }, { status: 404 });
    if (result.kind === 'already')
      return NextResponse.json(
        { error: 'This change order already has a final decision.' },
        { status: 409 },
      );
    if (result.kind === 'closed')
      return NextResponse.json(
        { error: 'This job was already invoiced or closed. Contact the business directly.' },
        { status: 409 },
      );
    return NextResponse.json(
      changeOrderDecisionResponseSchema.parse({
        status: result.kind,
        changeOrderId: result.changeOrderId,
        decisionAt: result.decisionAt.toISOString(),
      }),
    );
  } catch (error) {
    logApiFailure('change-order-links.approved', error);
    return NextResponse.json(
      { error: 'We could not save your decision. Please try again.' },
      { status: 500 },
    );
  }
}
