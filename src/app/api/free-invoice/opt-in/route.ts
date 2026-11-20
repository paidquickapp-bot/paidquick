// @polsia:user-owned — saves the optional, unchecked-by-default email opt-in at the free download.
// Consent only: this route never sends email.
import 'server-only';

import type { Prisma } from '@prisma/client';
import { NextResponse } from 'next/server';
import {
  clientKeyFromHeaders,
  createDownloadRateLimiter,
} from '@/lib/business/guest-invoice-download';
import { normalizeGuestEmail } from '@/lib/business/guest-invoice-verification';
import {
  FREE_INVOICE_OPT_IN_TEXT,
  freeInvoiceOptInRequestSchema,
  freeInvoiceOptInResponseSchema,
} from '@/lib/contracts/free-invoice-opt-in';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

const limiter = createDownloadRateLimiter(10, 10 * 60 * 1000);

/** Owner and QA addresses are stored but flagged so they are never counted or emailed. */
async function isInternalEmail(email: string): Promise<boolean> {
  const ownerEmails = [process.env.POLSIA_OWNER_EMAIL, process.env.POLSIA_COMPANY_EMAIL]
    .filter((value): value is string => Boolean(value))
    .map((value) => value.trim().toLowerCase());
  if (ownerEmails.includes(email)) return true;
  try {
    const marker = await prisma.qaUserAccount.findFirst({ where: { email }, select: { id: true } });
    return Boolean(marker);
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  if (!limiter.allow(clientKeyFromHeaders(request.headers))) {
    return NextResponse.json({ error: 'Too many tries. Wait a few minutes.' }, { status: 429 });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });
  }
  const parsed = freeInvoiceOptInRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Enter a valid email address.' },
      { status: 400 },
    );
  }

  const email = normalizeGuestEmail(parsed.data.email);
  const consent = {
    consentText: FREE_INVOICE_OPT_IN_TEXT[parsed.data.language],
    consentedAt: new Date(),
    sourcePage: parsed.data.sourcePage,
    language: parsed.data.language,
    visitorId: parsed.data.visitorId ?? null,
    documentSpec: (parsed.data.documentSpec ?? undefined) as Prisma.InputJsonValue | undefined,
    fileName: parsed.data.fileName ?? null,
    isInternal: await isInternalEmail(email),
    // Ticking the box again is a fresh, explicit opt-in.
    marketingOptedOutAt: null,
  };
  try {
    await prisma.freeInvoiceEmailOptIn.upsert({
      where: { email },
      create: { email, ...consent },
      update: consent,
    });
  } catch {
    return NextResponse.json({ error: "We couldn't save your email. Try again." }, { status: 500 });
  }
  return NextResponse.json(freeInvoiceOptInResponseSchema.parse({ status: 'saved' }), {
    status: 201,
  });
}
