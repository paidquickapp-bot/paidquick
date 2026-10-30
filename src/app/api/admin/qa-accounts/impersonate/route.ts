// @polsia:user-owned — only admins may open explicitly labelled QA users.
import 'server-only';

import { auth } from '@/lib/auth';
import { qaUserIdSchema } from '@/lib/contracts/qa-accounts';
import { prisma } from '@/lib/db';

export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  if (session.user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Send a valid QA account id.' }, { status: 400 });
  }
  const parsed = qaUserIdSchema.safeParse(body);
  if (!parsed.success)
    return Response.json({ error: 'Send a valid QA account id.' }, { status: 400 });

  const qaAccount = await prisma.qaUserAccount.findUnique({
    where: { userId: parsed.data.userId },
  });
  if (!qaAccount) {
    return Response.json(
      { error: 'Only QA-labelled user accounts can be opened.' },
      { status: 404 },
    );
  }
  const qaUser = await prisma.user.findUnique({ where: { id: qaAccount.userId } });
  if (
    !qaUser ||
    qaUser.email !== qaAccount.email ||
    !qaAccount.email.endsWith('@example.invalid') ||
    qaUser.role?.split(',').some((role) => role.trim() === 'admin')
  ) {
    return Response.json({ error: 'This QA account is not eligible to open.' }, { status: 409 });
  }

  return auth.api.impersonateUser({
    headers: request.headers,
    body: { userId: qaAccount.userId },
    asResponse: true,
  });
}
