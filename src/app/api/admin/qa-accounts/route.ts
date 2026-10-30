// @polsia:user-owned — admin-only QA account registry and cleanup boundary.
import 'server-only';

import { headers } from 'next/headers';
import { auth } from '@/lib/auth';
import { cleanupQaAccounts, createQaAccount, listQaAccounts } from '@/lib/business/qa-accounts';
import {
  qaAccountCleanupResponseSchema,
  qaAccountCreateResponseSchema,
  qaAccountCreateSchema,
  qaAccountListSchema,
} from '@/lib/contracts/qa-accounts';

async function adminResponse() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    return { session: null, response: Response.json({ error: 'Unauthorized' }, { status: 401 }) };
  }
  if (session.user.role !== 'admin') {
    return { session: null, response: Response.json({ error: 'Forbidden' }, { status: 403 }) };
  }
  return { session, response: null };
}

export async function GET() {
  const access = await adminResponse();
  if (access.response) return access.response;
  if (!access.session) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    return Response.json(qaAccountListSchema.parse({ accounts: await listQaAccounts() }));
  } catch {
    return Response.json({ error: 'Unable to load QA accounts.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const access = await adminResponse();
  if (access.response) return access.response;
  if (!access.session) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ errors: { form: 'Send a valid JSON body.' } }, { status: 400 });
  }

  const parsed = qaAccountCreateSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { errors: { form: 'Check the QA account details and try again.' } },
      {
        status: 400,
      },
    );
  }

  try {
    const account = await createQaAccount(parsed.data, access.session.user.id, request.headers);
    return Response.json(qaAccountCreateResponseSchema.parse({ account }), { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error && error.message.includes('Choose an existing QA Pro business')
        ? error.message
        : 'Unable to create the QA account.';
    return Response.json({ error: message }, { status: message.startsWith('Choose') ? 400 : 500 });
  }
}

export async function DELETE(request: Request) {
  const access = await adminResponse();
  if (access.response) return access.response;
  if (!access.session) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const result = await cleanupQaAccounts(request.headers);
    return Response.json(qaAccountCleanupResponseSchema.parse(result));
  } catch (error) {
    const identityError =
      error instanceof Error &&
      (error.message.includes('identity check failed') ||
        error.message.includes('owner check failed'));
    return Response.json(
      {
        error: identityError
          ? error.message
          : 'QA cleanup could not finish. QA labels were kept so you can safely retry.',
      },
      { status: identityError ? 409 : 500 },
    );
  }
}
