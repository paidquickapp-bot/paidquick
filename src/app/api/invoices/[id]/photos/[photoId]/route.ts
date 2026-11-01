// @polsia:user-owned — remove one Pro job photo from a hosted invoice.
import 'server-only';

import { NextResponse } from 'next/server';
import { removeJobPhoto } from '@/lib/business/invoice-job-photos';
import { requireProAccess } from '@/lib/business/pro-access';

export const dynamic = 'force-dynamic';

type RouteContext = { params: Promise<{ id: string; photoId: string }> };

export async function DELETE(request: Request, { params }: RouteContext) {
  try {
    const user = await requireProAccess(request);
    const { id, photoId } = await params;
    const removed = await removeJobPhoto({ invoiceId: id, userId: user.id, photoId });
    if (!removed) return NextResponse.json({ error: 'Photo not found.' }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof Response) return error;
    return NextResponse.json({ error: 'Unable to remove this photo.' }, { status: 500 });
  }
}
