// @polsia:user-owned — Pro job photos (before/after) for one hosted invoice.
import 'server-only';

import { NextResponse } from 'next/server';
import { ReceiptStorageError } from '@/lib/business/expense-receipts';
import { addJobPhoto, JobPhotoLimitError, listJobPhotos } from '@/lib/business/invoice-job-photos';
import { requireProAccess } from '@/lib/business/pro-access';
import {
  jobPhotoListResponseSchema,
  jobPhotoSchema,
  jobPhotoUploadRequestSchema,
  MAX_JOB_PHOTOS,
} from '@/lib/contracts/invoice-job-photos';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

type RouteContext = { params: Promise<{ id: string }> };

async function ownedInvoice(request: Request, id: string) {
  const user = await requireProAccess(request);
  const invoice = await prisma.hostedInvoice.findFirst({
    where: { id, userId: user.id },
    select: { id: true },
  });
  return { user, invoice };
}

export async function GET(request: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const { invoice } = await ownedInvoice(request, id);
    if (!invoice) return NextResponse.json({ error: 'Hosted invoice not found.' }, { status: 404 });
    return NextResponse.json(
      jobPhotoListResponseSchema.parse({
        items: await listJobPhotos(invoice.id),
        max: MAX_JOB_PHOTOS,
      }),
    );
  } catch (error) {
    if (error instanceof Response) return error;
    return NextResponse.json({ error: 'Unable to load job photos.' }, { status: 500 });
  }
}

export async function POST(request: Request, { params }: RouteContext) {
  let owned: Awaited<ReturnType<typeof ownedInvoice>>;
  try {
    const { id } = await params;
    owned = await ownedInvoice(request, id);
  } catch (error) {
    if (error instanceof Response) return error;
    return NextResponse.json({ error: 'Unable to add this photo.' }, { status: 500 });
  }
  if (!owned.invoice) {
    return NextResponse.json({ error: 'Hosted invoice not found.' }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  const parsed = jobPhotoUploadRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Choose a JPG, PNG, GIF, or WebP photo smaller than 8 MB.' },
      { status: 400 },
    );
  }

  try {
    const photo = await addJobPhoto({
      invoiceId: owned.invoice.id,
      userId: owned.user.id,
      photo: parsed.data.photo,
      label: parsed.data.label ?? null,
    });
    return NextResponse.json({ item: jobPhotoSchema.parse(photo) }, { status: 201 });
  } catch (error) {
    if (error instanceof JobPhotoLimitError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    if (error instanceof ReceiptStorageError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: 'Unable to add this photo.' }, { status: 500 });
  }
}
