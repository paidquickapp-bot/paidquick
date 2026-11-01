// @polsia:user-owned — Pro estimate list/create REST API.
import 'server-only';

import { NextResponse } from 'next/server';
import { z } from 'zod';
import { logApiFailure, withTransientDatabaseRetry } from '@/lib/business/api-reliability';
import { validateDeposit, validateEstimateDraft } from '@/lib/business/estimate';
import {
  createEstimate,
  EstimateIdempotencyConflictError,
  projectEstimate,
  projectOwnerEstimate,
} from '@/lib/business/estimate-delivery';
import { calculateInvoiceTotals } from '@/lib/business/invoice';
import { claimDraftAttachments } from '@/lib/business/job-attachments';
import { requireProAccess } from '@/lib/business/pro-access';
import { SavedClientRecipientUnavailableError } from '@/lib/business/saved-client-recipient';
import {
  estimateCreateRequestSchema,
  estimateListResponseSchema,
  estimateValidationErrorSchema,
} from '@/lib/contracts/estimate';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

function validationErrors(error: {
  issues: Array<{ path: Array<string | number>; message: string }>;
}) {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const field = issue.path.join('.') || 'form';
    if (!errors[field]) errors[field] = issue.message;
  }
  return errors;
}

export async function GET(request: Request) {
  let user: Awaited<ReturnType<typeof requireProAccess>>;
  try {
    user = await requireProAccess(request);
  } catch (response) {
    return response as Response;
  }
  try {
    return await withTransientDatabaseRetry(async () => {
      const estimates = await prisma.estimate.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: 'desc' },
      });
      return NextResponse.json(
        estimateListResponseSchema.parse({
          items: await Promise.all(estimates.map((estimate) => projectOwnerEstimate(estimate))),
        }),
      );
    });
  } catch (error) {
    logApiFailure('estimates.get', error);
    return NextResponse.json({ error: 'Unable to load estimates.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  let user: Awaited<ReturnType<typeof requireProAccess>>;
  try {
    user = await requireProAccess(request);
  } catch (response) {
    return response as Response;
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ errors: { form: 'Send a valid JSON body.' } }, { status: 400 });
  }
  const parsed = estimateCreateRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      estimateValidationErrorSchema.parse({ errors: validationErrors(parsed.error) }),
      { status: 400 },
    );
  }
  const draftErrors = validateEstimateDraft(parsed.data.draft);
  const depositError = validateDeposit(
    parsed.data.depositCents,
    calculateInvoiceTotals(parsed.data.draft).totalCents,
  );
  if (depositError) draftErrors.depositCents = depositError;
  if (Object.keys(draftErrors).length) {
    return NextResponse.json({ errors: draftErrors }, { status: 400 });
  }
  const rawIdempotencyKey = request.headers.get('idempotency-key');
  const idempotencyKey = rawIdempotencyKey ? z.string().uuid().safeParse(rawIdempotencyKey) : null;
  if (idempotencyKey && !idempotencyKey.success) {
    return NextResponse.json({ error: 'Send a valid estimate request key.' }, { status: 400 });
  }
  try {
    const created = await createEstimate({
      userId: user.id,
      senderName: user.name,
      request: parsed.data,
      idempotencyKey: idempotencyKey?.success ? idempotencyKey.data : undefined,
    });
    await claimDraftAttachments({
      draftId: parsed.data.attachmentDraftId,
      userId: user.id,
      owner: { estimateId: created.estimate.id },
    });
    return NextResponse.json({ item: projectEstimate(created.estimate) }, { status: 201 });
  } catch (error) {
    if (error instanceof EstimateIdempotencyConflictError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    if (error instanceof SavedClientRecipientUnavailableError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    logApiFailure('estimates.post', error);
    return NextResponse.json({ error: 'Unable to save this estimate.' }, { status: 500 });
  }
}
