// @polsia:user-owned — private owner-scoped saved-client collection API.

import 'server-only';

import { NextResponse } from 'next/server';
import { requireProAccess } from '@/lib/business/pro-access';
import { savedClientCreateSchema, savedClientListSchema } from '@/lib/contracts/saved-client';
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

export async function GET(request: Request) {
  const access = await getProUser(request);
  if (access.response) return access.response;

  try {
    const clients = await prisma.savedClient.findMany({
      where: { userId: access.user.id },
      orderBy: { updatedAt: 'desc' },
    });
    return NextResponse.json(savedClientListSchema.parse({ items: clients.map(serializeClient) }));
  } catch {
    return NextResponse.json({ error: 'Unable to load saved clients.' }, { status: 500 });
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

  const parsed = savedClientCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ errors: validationErrors(parsed.error) }, { status: 400 });
  }

  try {
    const client = await prisma.savedClient.create({
      data: { ...parsed.data, userId: access.user.id },
    });
    return NextResponse.json({ item: serializeClient(client) }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Unable to save this client.' }, { status: 500 });
  }
}
