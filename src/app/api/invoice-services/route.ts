// @polsia:user-owned — Pro saved invoice service API.
import 'server-only';

import { NextResponse } from 'next/server';
import { logApiFailure, withTransientDatabaseRetry } from '@/lib/business/api-reliability';
import { requireProAccess } from '@/lib/business/pro-access';
import {
  invoiceServiceCreateSchema,
  invoiceServiceListResponseSchema,
  invoiceServiceMutationResponseSchema,
} from '@/lib/contracts/invoice-services';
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
    id: item.id,
    name: item.name,
    description: item.description,
    rateCents: item.rateCents,
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString(),
  };
}

export async function GET(request: Request) {
  const access = await getProUser(request);
  if (access.response) return access.response;
  try {
    const items = await withTransientDatabaseRetry(() =>
      prisma.savedInvoiceService.findMany({
        where: { userId: access.user.id },
        orderBy: [{ createdAt: 'desc' }, { name: 'asc' }],
      }),
    );
    return NextResponse.json(
      invoiceServiceListResponseSchema.parse({ items: items.map(serialize) }),
    );
  } catch (error) {
    logApiFailure('invoice-services.get', error);
    return NextResponse.json({ error: 'Unable to load saved services.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const access = await getProUser(request);
  if (access.response) return access.response;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ errors: { form: 'Send a valid JSON body.' } }, { status: 400 });
  }
  const parsed = invoiceServiceCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ errors: validationErrors(parsed.error) }, { status: 400 });
  }
  try {
    const item = await prisma.savedInvoiceService.create({
      data: { ...parsed.data, userId: access.user.id },
    });
    return NextResponse.json(
      invoiceServiceMutationResponseSchema.parse({ item: serialize(item) }),
      {
        status: 201,
      },
    );
  } catch {
    return NextResponse.json({ error: 'Unable to save this service.' }, { status: 500 });
  }
}
