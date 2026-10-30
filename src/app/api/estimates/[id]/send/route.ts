// @polsia:user-owned — estimate email delivery REST API.
import 'server-only';

import { NextResponse } from 'next/server';
import { logApiFailure } from '@/lib/business/api-reliability';
import { sendEstimate } from '@/lib/business/estimate-delivery';
import { requireProAccess } from '@/lib/business/pro-access';
import { TrialUsageError } from '@/lib/business/pro-trial-usage';
import { estimateSendRequestSchema, estimateSendResponseSchema } from '@/lib/contracts/estimate';

export const dynamic = 'force-dynamic';

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    return await postEstimateSend(request, params);
  } catch (error) {
    logApiFailure('estimates.send.unhandled', error);
    return NextResponse.json(
      { error: 'The estimate could not be emailed. Your draft is saved so you can retry.' },
      { status: 500 },
    );
  }
}

async function postEstimateSend(request: Request, params: Promise<{ id: string }>) {
  let user: Awaited<ReturnType<typeof requireProAccess>>;
  try {
    user = await requireProAccess(request);
  } catch (response) {
    return response as Response;
  }
  const body = await request.json().catch(() => null);
  const parsed = estimateSendRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Confirm the displayed recipient before sending.' },
      { status: 400 },
    );
  }
  const { id } = await params;
  try {
    const result = await sendEstimate({
      id,
      userId: user.id,
      confirmedRecipient: parsed.data.confirmedRecipient,
    });
    if (result.kind === 'missing')
      return NextResponse.json({ error: 'Estimate not found.' }, { status: 404 });
    if (result.kind === 'invalid')
      return NextResponse.json({ error: 'This estimate cannot be sent.' }, { status: 409 });
    if (result.kind === 'recipient-changed') {
      return NextResponse.json(
        {
          error: 'The saved client email changed. Review the updated recipient before sending.',
          recipient: result.recipient,
        },
        { status: 409 },
      );
    }
    if (result.kind === 'recipient-unavailable')
      return NextResponse.json({ error: result.message }, { status: 409 });
    return NextResponse.json(
      estimateSendResponseSchema.parse({
        id: result.estimate.id,
        reviewUrl: result.reviewUrl,
        clientEmail: result.estimate.clientEmail,
        estimateNumber: result.estimate.estimateNumber,
        sentAt: result.sentAt.toISOString(),
      }),
    );
  } catch (error) {
    if (error instanceof TrialUsageError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.status },
      );
    }
    logApiFailure('estimates.send', error);
    return NextResponse.json(
      { error: 'The estimate could not be emailed. Your draft is saved so you can retry.' },
      { status: 502 },
    );
  }
}
