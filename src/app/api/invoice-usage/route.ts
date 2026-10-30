// @polsia:user-owned — current free invoice PDF allowance for the invoice editor.
import 'server-only';

import { NextResponse } from 'next/server';
import {
  getInvoicePdfUsage,
  invoiceUsageIdentityForEmail,
  invoiceUsageIdentityForUser,
  normalizeInvoiceUsageEmail,
} from '@/lib/business/invoice-pdf-usage';
import { hasProEntitlement } from '@/lib/business/pro-access';
import {
  invoiceUsageLookupSchema,
  invoiceUsageResponseSchema,
} from '@/lib/contracts/invoice-usage';
import { getSessionUser } from '@/lib/require-auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      invoiceUsageResponseSchema.parse({
        activePro: false,
        limit: 3,
        used: 0,
        remaining: null,
        periodKey: null,
      }),
    );
  }

  try {
    if (await hasProEntitlement(user)) {
      return NextResponse.json(
        invoiceUsageResponseSchema.parse({
          activePro: true,
          limit: null,
          used: 0,
          remaining: null,
          periodKey: null,
        }),
      );
    }
    const usage = await getInvoicePdfUsage({
      identityKey: invoiceUsageIdentityForUser(user.id),
      userId: user.id,
    });
    return NextResponse.json(invoiceUsageResponseSchema.parse({ activePro: false, ...usage }));
  } catch {
    return NextResponse.json({ error: 'Unable to load invoice usage right now.' }, { status: 503 });
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });
  }

  const parsed = invoiceUsageLookupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });
  }

  try {
    const user = await getSessionUser();
    if (user) {
      if (await hasProEntitlement(user)) {
        return NextResponse.json(
          invoiceUsageResponseSchema.parse({
            activePro: true,
            limit: null,
            used: 0,
            remaining: null,
            periodKey: null,
          }),
        );
      }
      const usage = await getInvoicePdfUsage({
        identityKey: invoiceUsageIdentityForUser(user.id),
        userId: user.id,
      });
      return NextResponse.json(invoiceUsageResponseSchema.parse({ activePro: false, ...usage }));
    }

    const usage = await getInvoicePdfUsage({
      identityKey: invoiceUsageIdentityForEmail(normalizeInvoiceUsageEmail(parsed.data.email)),
    });
    return NextResponse.json(invoiceUsageResponseSchema.parse({ activePro: false, ...usage }));
  } catch {
    return NextResponse.json({ error: 'Unable to load invoice usage right now.' }, { status: 503 });
  }
}
