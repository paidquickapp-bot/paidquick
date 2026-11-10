// @polsia:user-owned — admin-only, read-only list of website contact-form messages.
import 'server-only';

import { headers } from 'next/headers';
import { auth } from '@/lib/auth';
import { contactMessageListSchema } from '@/lib/contracts/contact-messages';
import { prisma } from '@/lib/db';

const PAGE_SIZE = 50;

function hasAdminRole(role: string | null | undefined): boolean {
  return role?.split(',').some((item) => item.trim() === 'admin') ?? false;
}

export async function GET(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  if (!hasAdminRole(session.user.role)) {
    return Response.json({ error: 'Forbidden' }, { status: 403 });
  }

  const cursor = new URL(request.url).searchParams.get('cursor');
  if (cursor !== null && cursor.trim().length === 0) {
    return Response.json({ error: 'Invalid cursor.' }, { status: 400 });
  }

  try {
    const rows = await prisma.contactMessage.findMany({
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: PAGE_SIZE + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });
    const hasMore = rows.length > PAGE_SIZE;
    const page = rows.slice(0, PAGE_SIZE);
    return Response.json(
      contactMessageListSchema.parse({
        items: page.map((row) => ({
          id: row.id,
          name: row.name,
          email: row.email,
          message: row.message,
          createdAt: row.createdAt.toISOString(),
        })),
        nextCursor: hasMore ? (page.at(-1)?.id ?? null) : null,
      }),
    );
  } catch {
    return Response.json({ error: 'Unable to load contact messages.' }, { status: 500 });
  }
}
