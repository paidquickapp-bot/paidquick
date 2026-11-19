// @polsia:user-owned
//
// GET  /api/translate-descriptions -> is translation on, and how many free ones are left today
// POST /api/translate-descriptions -> translate the line descriptions the contractor typed
// PUBLIC (no-signup invoice tool). Free, 3 per visitor per Eastern day. See
// src/lib/business/description-translation.ts.
import 'server-only';
import { NextResponse } from 'next/server';
import {
  translateDescriptions,
  translationApiKey,
  translationLimiter,
} from '@/lib/business/description-translation';
import { clientKeyFromHeaders } from '@/lib/business/guest-invoice-download';
import {
  descriptionTranslationRequestSchema,
  FREE_TRANSLATIONS_PER_DAY,
} from '@/lib/contracts/description-translation';

export const dynamic = 'force-dynamic';

function visitorKey(headers: Headers): string {
  const value = (headers.get('cookie') ?? '').match(/(?:^|;\s*)polsia_vid=([^;]+)/)?.[1];
  return value && /^[A-Za-z0-9_-]{8,128}$/.test(value)
    ? value
    : `ip-${clientKeyFromHeaders(headers)}`;
}

export async function GET(req: Request) {
  const ip = clientKeyFromHeaders(req.headers);
  return NextResponse.json(
    {
      available: translationApiKey() !== null,
      remaining: translationLimiter.remaining(visitorKey(req.headers), ip),
      limit: FREE_TRANSLATIONS_PER_DAY,
    },
    { headers: { 'cache-control': 'no-store' } },
  );
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = descriptionTranslationRequestSchema.safeParse(body);
  if (!parsed.success || parsed.data.from === parsed.data.to) {
    return NextResponse.json({ error: 'invalid' }, { status: 400 });
  }
  if (!translationApiKey()) return NextResponse.json({ error: 'unavailable' }, { status: 424 });

  const visitor = visitorKey(req.headers);
  const ip = clientKeyFromHeaders(req.headers);
  if (!translationLimiter.take(visitor, ip)) {
    return NextResponse.json({ error: 'limit', remaining: 0 }, { status: 429 });
  }
  const result = await translateDescriptions(parsed.data.lines, parsed.data.from, parsed.data.to);
  if (!result.ok) {
    // A failed call doesn't use up one of the visitor's free translations.
    translationLimiter.refund(visitor, ip);
    if (result.reason === 'failed') {
      console.error('translate-descriptions failed', result.upstream, result.type);
    }
    // 424, not 502/503: App Platform replaces 5xx bodies with its own error page.
    return NextResponse.json(
      { error: result.reason, upstream: result.upstream ?? null, type: result.type ?? null },
      { status: 424 },
    );
  }
  return NextResponse.json({
    translations: result.translations,
    remaining: translationLimiter.remaining(visitor, ip),
  });
}
