// @polsia:user-owned — public account-free estimate approval REST API.
import 'server-only';

import { NextResponse } from 'next/server';
import { decideEstimate } from '@/lib/business/estimate-delivery';
import { estimateAcceptResponseSchema } from '@/lib/contracts/estimate';

export const dynamic = 'force-dynamic';

export async function POST(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const result = await decideEstimate(token, 'accepted');
  if (result.kind === 'missing')
    return NextResponse.json({ error: 'Estimate not found.' }, { status: 404 });
  if (result.kind === 'already')
    return NextResponse.json(
      { error: 'This estimate already has a final decision.' },
      { status: 409 },
    );
  try {
    return NextResponse.json(
      estimateAcceptResponseSchema.parse({
        status: 'accepted',
        estimateId: result.estimate?.id,
        decisionAt: result.decisionAt.toISOString(),
      }),
    );
  } catch {
    return NextResponse.json({ error: 'This estimate could not be approved.' }, { status: 500 });
  }
}
