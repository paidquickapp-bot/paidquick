// @polsia:user-owned — serves job photos, attachments and receipt images that were stored private
// in Spaces (when the bucket/key refuses public-read). Keys hold a random UUID, so a link works
// like the public Spaces URL it replaces: whoever has the invoice link can open its photos.
import 'server-only';

import { NextResponse } from 'next/server';
import { getSpacesObject } from '@/lib/business/expense-receipts';

export const dynamic = 'force-dynamic';

const CONTENT_TYPES: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  gif: 'image/gif',
  webp: 'image/webp',
  pdf: 'application/pdf',
};

export async function GET(_request: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const { key: parts } = await params;
  const key = parts.map((part) => decodeURIComponent(part)).join('/');
  const object = await getSpacesObject(key);
  if (!object?.body) return NextResponse.json({ error: 'File not found.' }, { status: 404 });
  const ext = key.split('.').pop()?.toLowerCase() ?? '';
  return new NextResponse(object.body, {
    status: 200,
    headers: {
      'content-type': CONTENT_TYPES[ext] ?? 'application/octet-stream',
      'content-disposition': 'inline',
      'cache-control': 'public, max-age=31536000, immutable',
      'x-content-type-options': 'nosniff',
    },
  });
}
