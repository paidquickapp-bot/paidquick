// @polsia:user-owned — private owner-scoped saved-client item API.

import 'server-only';

import { NextResponse } from 'next/server';
import { requireProAccess } from '@/lib/business/pro-access';
import {
  savedClientDeleteResponseSchema,
  savedClientMutationResponseSchema,
  savedClientUpdateSchema,
} from '@/lib/contracts/saved-client';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

function serializeClient(client: {
  id: string;
  name: string;
  company: string | null;
  email: string | null;
  phone: string | null;
  language: string;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    id: client.id,
    name: client.name,
    company: client.company,
    email: client.email,
    phone: client.phone,
    language: client.language === 'es' ? 'es' : 'en',
    createdAt: client.createdAt.toISOString(),
    updatedAt: client.updatedAt.toISOString(),
  };
}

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

async function clientIdFrom(context: { params: Promise<{ clientId: string }> }) {
  return (await context.params).clientId;
}

export async function PATCH(request: Request, context: { params: Promise<{ clientId: string }> }) {
  const access = await getProUser(request);
  if (access.response) return access.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ errors: { form: 'Send a valid JSON body.' } }, { status: 400 });
  }

  const parsed = savedClientUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ errors: validationErrors(parsed.error) }, { status: 400 });
  }

  try {
    const clientId = await clientIdFrom(context);
    const updated = await prisma.savedClient.updateMany({
      where: { id: clientId, userId: access.user.id },
      data: parsed.data,
    });
    if (updated.count === 0) {
      return NextResponse.json({ error: 'Saved client not found.' }, { status: 404 });
    }

    const client = await prisma.savedClient.findFirst({
      where: { id: clientId, userId: access.user.id },
    });
    if (!client) return NextResponse.json({ error: 'Saved client not found.' }, { status: 404 });
    return NextResponse.json(
      savedClientMutationResponseSchema.parse({ item: serializeClient(client) }),
    );
  } catch {
    return NextResponse.json({ error: 'Unable to update this client.' }, { status: 500 });
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ clientId: string }> }) {
  const access = await getProUser(request);

  if (access.response) return access.response;

  try {
    const clientId = await clientIdFrom(context);
    const deleted = await prisma.savedClient.deleteMany({
      where: { id: clientId, userId: access.user.id },
    });
    if (deleted.count === 0) {
      return NextResponse.json({ error: 'Saved client not found.' }, { status: 404 });
    }
    return NextResponse.json(savedClientDeleteResponseSchema.parse({ ok: true }));
  } catch {
    return NextResponse.json({ error: 'Unable to delete this client.' }, { status: 500 });
  }
}
