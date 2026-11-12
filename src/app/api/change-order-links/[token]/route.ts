// @polsia:user-owned — public account-free change order review REST API.
import 'server-only';

import { NextResponse } from 'next/server';
import { logApiFailure, withTransientDatabaseRetry } from '@/lib/business/api-reliability';
import {
  markChangeOrderViewed,
  projectPublicChangeOrder,
} from '@/lib/business/change-order-delivery';
import { changeOrderPublicResponseSchema } from '@/lib/contracts/change-order';

export const dynamic = 'force-dynamic';

export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  let row: Awaited<ReturnType<typeof markChangeOrderViewed>>;
  try {
    row = await withTransientDatabaseRetry(() => markChangeOrderViewed(token));
  } catch (error) {
    logApiFailure('change-order-links.get', error);
    return NextResponse.json(
      { error: 'This change order is temporarily unavailable.' },
      { status: 503 },
    );
  }
  const viewed = row;
  if (!viewed) return NextResponse.json({ error: 'Change order not found.' }, { status: 404 });
  try {
    const projected = await withTransientDatabaseRetry(() => projectPublicChangeOrder(viewed));
    if (!projected) return NextResponse.json({ error: 'Change order not found.' }, { status: 404 });
    return NextResponse.json(changeOrderPublicResponseSchema.parse(projected));
  } catch (error) {
    logApiFailure('change-order-links.project', error);
    return NextResponse.json(
      { error: 'This change order is no longer available.' },
      { status: 404 },
    );
  }
}
