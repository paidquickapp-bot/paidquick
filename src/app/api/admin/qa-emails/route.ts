// @polsia:user-owned — admin-only QA email history read boundary.
import 'server-only';

import { headers } from 'next/headers';
import { auth } from '@/lib/auth';
import { qaEmailListSchema } from '@/lib/contracts/qa-emails';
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
    const rows = await prisma.qaEmailLog.findMany({
      orderBy: [{ sentAt: 'desc' }, { id: 'desc' }],
      take: PAGE_SIZE + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });
    const hasMore = rows.length > PAGE_SIZE;
    const page = rows.slice(0, PAGE_SIZE);
    return Response.json(
      qaEmailListSchema.parse({
        items: page.map((row) => ({
          id: row.id,
          recipient: row.recipient,
          subject: row.subject,
          sentAt: row.sentAt.toISOString(),
          htmlBody: row.htmlBody,
          textBody: row.textBody,
          qaAccountKind: row.qaAccountKind,
          links: row.links,
          pdfLinks: row.pdfLinks,
        })),
        nextCursor: hasMore ? (page.at(-1)?.id ?? null) : null,
      }),
    );
  } catch {
    return Response.json({ error: 'Unable to load QA email history.' }, { status: 500 });
  }
}
