// @polsia:user-owned — public bearer-token client invoice portal API.
import 'server-only';

import { NextResponse } from 'next/server';
import { getClientPortalByToken } from '@/lib/business/client-portal';
import { clientPortalErrorSchema, clientPortalResponseSchema } from '@/lib/contracts/client-portal';

export const dynamic = 'force-dynamic';

export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  try {
    const portal = await getClientPortalByToken(token);
    if (!portal) {
      return NextResponse.json(
        clientPortalErrorSchema.parse({ error: 'Client portal not found.' }),
        {
          status: 404,
        },
      );
    }
    return NextResponse.json(clientPortalResponseSchema.parse(portal));
  } catch {
    return NextResponse.json(
      clientPortalErrorSchema.parse({ error: 'Client portal unavailable.' }),
      {
        status: 500,
      },
    );
  }
}
