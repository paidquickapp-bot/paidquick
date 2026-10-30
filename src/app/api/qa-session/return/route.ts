// @polsia:user-owned — return only from an active QA impersonation session.
import 'server-only';

import { auth } from '@/lib/auth';
import { prisma } from '@/lib/db';

export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  if (!session.session.impersonatedBy) {
    return Response.json({ error: 'No QA session is active.' }, { status: 403 });
  }

  const qaAccount = await prisma.qaUserAccount.findUnique({ where: { userId: session.user.id } });
  if (!qaAccount)
    return Response.json({ error: 'This is not a QA account session.' }, { status: 403 });
  if (
    session.user.email !== qaAccount.email ||
    !qaAccount.email.endsWith('@example.invalid') ||
    session.user.role?.split(',').some((role) => role.trim() === 'admin')
  ) {
    return Response.json({ error: 'This is not an eligible QA session.' }, { status: 403 });
  }

  return auth.api.stopImpersonating({ headers: request.headers, asResponse: true });
}
