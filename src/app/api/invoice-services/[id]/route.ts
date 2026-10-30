// @polsia:user-owned — Pro saved invoice service mutation API.
import 'server-only';

import { NextResponse } from 'next/server';
import { requireProAccess } from '@/lib/business/pro-access';
import {
  invoiceServiceMutationResponseSchema,
  invoiceServiceUpdateSchema,
} from '@/lib/contracts/invoice-services';
import { prisma } from '@/lib/db';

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

async function getProUser(request: Request) {
  try {
    return { user: await requireProAccess(request) };
  } catch (response) {
    return { response: response as Response };
  }
}

function serialize(item: {
  id: string;
  name: string;
  description: string;
  rateCents: number;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    ...item,
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString(),
  };
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const access = await getProUser(request);
  if (access.response) return access.response;
  const { id } = await params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ errors: { form: 'Send a valid JSON body.' } }, { status: 400 });
  }
  const parsed = invoiceServiceUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ errors: validationErrors(parsed.error) }, { status: 400 });
  }
  try {
    const updated = await prisma.savedInvoiceService.updateMany({
      where: { id, userId: access.user.id },
      data: parsed.data,
    });
    if (updated.count === 0)
      return NextResponse.json({ error: 'Saved service not found.' }, { status: 404 });
    const item = await prisma.savedInvoiceService.findFirst({
      where: { id, userId: access.user.id },
    });
    if (!item) return NextResponse.json({ error: 'Saved service not found.' }, { status: 404 });
    return NextResponse.json(invoiceServiceMutationResponseSchema.parse({ item: serialize(item) }));
  } catch {
    return NextResponse.json({ error: 'Unable to update this service.' }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const access = await getProUser(request);
  if (access.response) return access.response;
  const { id } = await params;
  try {
    const deleted = await prisma.savedInvoiceService.deleteMany({
      where: { id, userId: access.user.id },
    });
    if (deleted.count === 0)
      return NextResponse.json({ error: 'Saved service not found.' }, { status: 404 });
    return new Response(null, { status: 204 });
  } catch {
    return NextResponse.json({ error: 'Unable to delete this service.' }, { status: 500 });
  }
}
