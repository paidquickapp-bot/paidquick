// @polsia:user-owned — Pro job photos + file attachments (permits, receipts) for an invoice,
// an estimate, or an unsaved editor draft.
import 'server-only';

import { NextResponse } from 'next/server';
import {
  addJobAttachment,
  JobAttachmentFileError,
  JobAttachmentLimitError,
  listJobAttachments,
  ownsJobAttachmentTarget,
  ReceiptStorageError,
} from '@/lib/business/job-attachments';
import { requireProAccess } from '@/lib/business/pro-access';
import {
  jobAttachmentItemResponseSchema,
  jobAttachmentListResponseSchema,
  jobAttachmentTargetSchema,
  jobAttachmentUploadRequestSchema,
  MAX_JOB_ATTACHMENTS,
} from '@/lib/contracts/job-attachments';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  let user: Awaited<ReturnType<typeof requireProAccess>>;
  try {
    user = await requireProAccess(request);
  } catch (response) {
    return response as Response;
  }
  const url = new URL(request.url);
  const target = jobAttachmentTargetSchema.safeParse({
    type: url.searchParams.get('type'),
    id: url.searchParams.get('id'),
  });
  if (!target.success) return NextResponse.json({ error: 'Invalid target.' }, { status: 400 });
  try {
    if (!(await ownsJobAttachmentTarget(target.data, user.id))) {
      return NextResponse.json({ error: 'Not found.' }, { status: 404 });
    }
    return NextResponse.json(
      jobAttachmentListResponseSchema.parse({
        items: await listJobAttachments(target.data, user.id),
        max: MAX_JOB_ATTACHMENTS,
      }),
    );
  } catch {
    return NextResponse.json({ error: 'Unable to load attachments.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  let user: Awaited<ReturnType<typeof requireProAccess>>;
  try {
    user = await requireProAccess(request);
  } catch (response) {
    return response as Response;
  }
  const body = await request.json().catch(() => null);
  const parsed = jobAttachmentUploadRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Choose a photo or PDF to attach.' },
      { status: 400 },
    );
  }
  try {
    if (!(await ownsJobAttachmentTarget(parsed.data.target, user.id))) {
      return NextResponse.json({ error: 'Not found.' }, { status: 404 });
    }
    const item = await addJobAttachment({
      target: parsed.data.target,
      userId: user.id,
      kind: parsed.data.kind,
      file: parsed.data.file,
      label: parsed.data.label ?? null,
      caption: parsed.data.caption ?? null,
    });
    return NextResponse.json(jobAttachmentItemResponseSchema.parse({ item }), { status: 201 });
  } catch (error) {
    if (error instanceof JobAttachmentLimitError || error instanceof JobAttachmentFileError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof ReceiptStorageError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: 'Unable to attach this file.' }, { status: 500 });
  }
}
