// @polsia:user-owned — edit the caption/label of, or remove, one Pro job attachment.
import 'server-only';

import { NextResponse } from 'next/server';
import { removeJobAttachment, updateJobAttachment } from '@/lib/business/job-attachments';
import { requireProAccess } from '@/lib/business/pro-access';
import {
  jobAttachmentItemResponseSchema,
  jobAttachmentUpdateRequestSchema,
} from '@/lib/contracts/job-attachments';

export const dynamic = 'force-dynamic';

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: RouteContext) {
  let user: Awaited<ReturnType<typeof requireProAccess>>;
  try {
    user = await requireProAccess(request);
  } catch (response) {
    return response as Response;
  }
  const { id } = await params;
  const parsed = jobAttachmentUpdateRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Captions can be up to 120 characters.' }, { status: 400 });
  }
  try {
    const item = await updateJobAttachment({ id, userId: user.id, ...parsed.data });
    if (!item) return NextResponse.json({ error: 'Attachment not found.' }, { status: 404 });
    return NextResponse.json(jobAttachmentItemResponseSchema.parse({ item }));
  } catch {
    return NextResponse.json({ error: 'Unable to save this change.' }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: RouteContext) {
  let user: Awaited<ReturnType<typeof requireProAccess>>;
  try {
    user = await requireProAccess(request);
  } catch (response) {
    return response as Response;
  }
  const { id } = await params;
  try {
    const removed = await removeJobAttachment({ id, userId: user.id });
    if (!removed) return NextResponse.json({ error: 'Attachment not found.' }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Unable to remove this attachment.' }, { status: 500 });
  }
}
