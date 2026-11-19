// @polsia:user-owned — /api/translate-descriptions: availability, validation and the daily limit.
// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

function request(body: unknown, visitor = 'visitor-aaaa1111'): Request {
  return new Request('https://paidquick.test/api/translate-descriptions', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      cookie: `polsia_vid=${visitor}`,
      'x-forwarded-for': '203.0.113.9',
    },
    body: JSON.stringify(body),
  });
}

const valid = { lines: ['Pintura de sala'], from: 'es', to: 'en' };

describe('translate descriptions route', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        Response.json({
          content: [{ type: 'text', text: '{"translations":["Living room painting"]}' }],
        }),
      ),
    );
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('reports unavailable without a key', async () => {
    vi.stubEnv('ANTHROPIC_API_KEY', '');
    const { GET, POST } = await import('@/app/api/translate-descriptions/route');
    const status = await (await GET(request(valid))).json();
    expect(status).toEqual({ available: false, remaining: 3, limit: 3 });
    expect((await POST(request(valid))).status).toBe(424);
  });

  it('rejects bad input', async () => {
    vi.stubEnv('ANTHROPIC_API_KEY', 'test-key');
    const { POST } = await import('@/app/api/translate-descriptions/route');
    expect((await POST(request({ lines: [], from: 'es', to: 'en' }))).status).toBe(400);
    expect((await POST(request({ lines: ['x'], from: 'es', to: 'es' }))).status).toBe(400);
  });

  it('translates 3 times a day per visitor, then answers 429', async () => {
    vi.stubEnv('ANTHROPIC_API_KEY', 'test-key');
    const { POST } = await import('@/app/api/translate-descriptions/route');
    for (const left of [2, 1, 0]) {
      const response = await POST(request(valid));
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({
        translations: ['Living room painting'],
        remaining: left,
      });
    }
    expect((await POST(request(valid))).status).toBe(429);
  });

  it('reports the service status on failure without using up a free translation', async () => {
    vi.stubEnv('ANTHROPIC_API_KEY', 'test-key');
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        Response.json({ error: { type: 'authentication_error' } }, { status: 401 }),
      ),
    );
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { GET, POST } = await import('@/app/api/translate-descriptions/route');
    const response = await POST(request(valid));
    expect(response.status).toBe(424);
    expect(await response.json()).toEqual({
      error: 'failed',
      upstream: 401,
      type: 'authentication_error',
    });
    expect((await (await GET(request(valid))).json()).remaining).toBe(3);
  });
});
