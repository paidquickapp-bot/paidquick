// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  calls: [] as Array<{ url: string; headers: Record<string, string> }>,
  statuses: [] as number[],
}));

vi.mock('server-only', () => ({}));
vi.mock('aws4fetch', () => ({
  AwsClient: class {
    async fetch(url: string, init: { headers?: Record<string, string> }) {
      state.calls.push({ url, headers: init.headers ?? {} });
      const status = state.statuses.shift() ?? 200;
      return new Response(status === 200 ? '' : '<Error><Code>AccessDenied</Code></Error>', {
        status,
      });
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
});

describe('Spaces uploads', () => {
  it('uses a public URL when public-read is accepted', async () => {
    const result = await uploadSpacesImage(photo, 'job-photos');
    expect(state.calls).toHaveLength(1);
    expect(state.calls[0]?.headers['x-amz-acl']).toBe('public-read');
    expect(result.url).toMatch(
      /^https:\/\/paidquick-receipts\.nyc3\.digitaloceanspaces\.com\/job-photos\//,
    );
  });

  it('falls back to a private object served by the app when public-read is refused', async () => {
    state.statuses = [400, 200];
    const result = await uploadSpacesPdf(Buffer.from('%PDF-1.4'), 'job-photos');
    expect(state.calls).toHaveLength(2);
    expect(state.calls[1]?.headers['x-amz-acl']).toBeUndefined();
    expect(result.url).toMatch(/\/api\/storage\/job-photos\/\d{4}-\d{2}\/[0-9a-f-]{36}\.pdf$/);
  });

  it('only serves app-owned keys back', async () => {
    expect(await getSpacesObject('pq-restore-20261031.sql')).toBeNull();
    expect(await getSpacesObject('job-photos/../secret')).toBeNull();
    expect(state.calls).toHaveLength(0);
  });
});
