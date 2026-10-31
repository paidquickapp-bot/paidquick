// @vitest-environment node
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  findReferralCode: vi.fn(),
  recordReferralClick: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/business/referrals', () => mocks);

import { GET } from '@/app/r/[code]/route';

const codes: Record<string, { id: string; code: string; language: string }> = {
  sam7k2q: { id: 'code-sam', code: 'sam7k2q', language: 'en' },
  ana4mnp: { id: 'code-ana', code: 'ana4mnp', language: 'es' },
};

function visit(path: string, cookie?: string) {
  const request = new NextRequest(`https://www.paidquickapp.com${path}`, {
    headers: cookie ? { cookie } : {},
  });
  const code = path.split('/')[2]?.split('?')[0] ?? '';
  return GET(request, { params: Promise.resolve({ code }) });
}

beforeEach(() => {
  mocks.findReferralCode
    .mockReset()
    .mockImplementation(async (code: string) => codes[code] ?? null);
  mocks.recordReferralClick.mockReset().mockResolvedValue(undefined);
});

describe('/r/{code}', () => {
  it('records a click, sets a 60-day pq_ref cookie and keeps utm params', async () => {
    const response = await visit('/r/sam7k2q?utm_source=facebook&foo=1');
    expect(response.status).toBe(307);
    expect(response.headers.get('location')).toBe('/?utm_source=facebook');
    expect(mocks.recordReferralClick).toHaveBeenCalledWith(
      expect.objectContaining({ codeId: 'code-sam', utmSource: 'facebook' }),
    );
    const cookie = response.headers.get('set-cookie') ?? '';
    expect(cookie).toContain('pq_ref=sam7k2q');
    expect(cookie).toContain('Max-Age=5184000');
  });

  it('keeps the first referrer when a valid cookie already exists', async () => {
    const response = await visit('/r/ana4mnp', 'pq_ref=sam7k2q');
    expect(response.headers.get('set-cookie')).toBeNull();
    expect(response.headers.get('location')).toBe('/es');
  });

  it('replaces a cookie that points at a code that no longer exists', async () => {
    const response = await visit('/r/sam7k2q', 'pq_ref=gone9999');
    expect(response.headers.get('set-cookie') ?? '').toContain('pq_ref=sam7k2q');
  });

  it('just redirects for unknown codes, honoring ?lang=es', async () => {
    const response = await visit('/r/nobody12?lang=es');
    expect(response.headers.get('location')).toBe('/es');
    expect(response.headers.get('set-cookie')).toBeNull();
    expect(mocks.recordReferralClick).not.toHaveBeenCalled();
  });
});
