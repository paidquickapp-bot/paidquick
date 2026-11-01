// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  calls: [] as Array<{ url: string; headers: Record<string, string>; rawBody: boolean }>,
  statuses: [] as number[],
}));

vi.mock('server-only', () => ({}));
vi.mock('aws4fetch', () => ({
  AwsClient: class {
    async sign(url: string, init: { method: string; headers?: Record<string, string> }) {
      return new Request(url, {
        method: init.method,
        headers: { ...init.headers, authorization: 'signed' },
      });
    }
    async fetch(url: string) {
      state.calls.push({ url, headers: {}, rawBody: false });
      return new Response('', { status: 200 });
    }
  },
}));

import {
  getSpacesObject,
  uploadSpacesImage,
  uploadSpacesPdf,
} from '@/lib/business/expense-receipts';

const photo = {
  fileName: 'a.jpg',
  mimeType: 'image/jpeg' as const,
  data: Buffer.from('jpegdata').toString('base64'),
};

beforeEach(() => {
  state.calls = [];
  state.statuses = [];
  process.env.SPACES_KEY = 'k';
  process.env.SPACES_SECRET = 's';
  process.env.SPACES_BUCKET = 'paidquick-receipts';
  process.env.SPACES_REGION = 'nyc3';
  delete process.env.SPACES_PUBLIC_URL;
  vi.stubGlobal('fetch', async (url: string, init: { headers: HeadersInit; body?: unknown }) => {
    state.calls.push({
      url,
      headers: Object.fromEntries(new Headers(init.headers).entries()),
      // Raw bytes (not a stream) is what gives Spaces a Content-Length.
      rawBody: ArrayBuffer.isView(init.body),
    });
    const status = state.statuses.shift() ?? 200;
    return new Response(status === 200 ? '' : '<Error><Code>AccessDenied</Code></Error>', {
      status,
    });
  });
});

describe('Spaces uploads', () => {
  it('signs, then sends raw bytes with a public-read ACL', async () => {
    const result = await uploadSpacesImage(photo, 'job-photos');
    expect(state.calls).toHaveLength(1);
    expect(state.calls[0]).toMatchObject({ rawBody: true });
    expect(state.calls[0]?.headers['x-amz-acl']).toBe('public-read');
    expect(state.calls[0]?.headers.authorization).toBe('signed');
    expect(result.url).toMatch(
      /^https:\/\/paidquick-receipts\.nyc3\.digitaloceanspaces\.com\/job-photos\//,
    );
  });

  it('falls back to a private object served by the app when public-read is refused', async () => {
    state.statuses = [403, 200];
    const result = await uploadSpacesPdf(Buffer.from('%PDF-1.4'), 'job-photos');
    expect(state.calls).toHaveLength(2);
    expect(state.calls[1]?.headers['x-amz-acl']).toBeUndefined();
    expect(result.url).toMatch(/\/api\/storage\/job-photos\/\d{4}-\d{2}\/[0-9a-f-]{36}\.pdf$/);
  });

  it('reports the storage error code when both attempts fail', async () => {
    state.statuses = [403, 403];
    await expect(uploadSpacesImage(photo, 'job-photos')).rejects.toThrow(
      'Receipt upload failed (AccessDenied).',
    );
  });

  it('only serves app-owned keys back', async () => {
    expect(await getSpacesObject('pq-restore-20261031.sql')).toBeNull();
    expect(await getSpacesObject('job-photos/../secret')).toBeNull();
    expect(state.calls).toHaveLength(0);
  });
});
