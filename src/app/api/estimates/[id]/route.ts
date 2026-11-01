// @polsia:user-owned — owned estimate read/update REST API.
import 'server-only';

import { NextResponse } from 'next/server';
import { validateDeposit, validateEstimateDraft } from '@/lib/business/estimate';
import { projectOwnerEstimate, updateEstimate } from '@/lib/business/estimate-delivery';
import { calculateInvoiceTotals } from '@/lib/business/invoice';
import { claimDraftAttachments } from '@/lib/business/job-attachments';
import { requireProAccess } from '@/lib/business/pro-access';
import {
  resolveSavedClientRecipient,
  SavedClientRecipientUnavailableError,
} from '@/lib/business/saved-client-recipient';
import {
  estimateCreateRequestSchema,
  estimateDetailResponseSchema,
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

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  let user: Awaited<ReturnType<typeof requireProAccess>>;
  try {
    user = await requireProAccess(request);
  } catch (response) {
    return response as Response;
  }
  const { id } = await params;
  const estimate = await prisma.estimate.findFirst({ where: { id, userId: user.id } });
  if (!estimate) return NextResponse.json({ error: 'Estimate not found.' }, { status: 404 });
  try {
    const projected = await projectOwnerEstimate(estimate);
    const recipient = await resolveSavedClientRecipient({
      userId: user.id,
      clientName: estimate.clientName,
      snapshotEmail: estimate.clientEmail,
      savedClientId: estimate.savedClientId,
    });
    return NextResponse.json(
      estimateDetailResponseSchema.parse({
        item: {
          ...projected,
          clientEmail: recipient.email,
          savedClientId: recipient.savedClientId,
          recipientSource: recipient.source,
        },
      }),
    );
  } catch (error) {
    if (error instanceof SavedClientRecipientUnavailableError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    return NextResponse.json({ error: 'This estimate is no longer valid.' }, { status: 500 });
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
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
  const errors = validateEstimateDraft(parsed.data.draft);
  const depositError = validateDeposit(
    parsed.data.depositCents,
    calculateInvoiceTotals(parsed.data.draft).totalCents,
  );
  if (depositError) errors.depositCents = depositError;
  if (Object.keys(errors).length) return NextResponse.json({ errors }, { status: 400 });
  const { id } = await params;
  try {
    const result = await updateEstimate({ id, userId: user.id, request: parsed.data });
    if (result.kind === 'missing')
      return NextResponse.json({ error: 'Estimate not found.' }, { status: 404 });
    if (result.kind === 'locked')
      return NextResponse.json({ error: 'Sent estimates cannot be edited.' }, { status: 409 });
    await claimDraftAttachments({
      draftId: parsed.data.attachmentDraftId,
      userId: user.id,
      owner: { estimateId: result.estimate.id },
    });
    return NextResponse.json({ item: await projectOwnerEstimate(result.estimate) });
  } catch (error) {
    if (error instanceof SavedClientRecipientUnavailableError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    return NextResponse.json({ error: 'Unable to update this estimate.' }, { status: 500 });
  }
}
