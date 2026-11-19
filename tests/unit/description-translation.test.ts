// @polsia:user-owned — Release 2: translating typed invoice descriptions (free, 3 a day).
// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

import {
  createDailyTranslationLimiter,
  parseTranslations,
  translateDescriptions,
  translationSystemPrompt,
} from '@/lib/business/description-translation';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('parseTranslations', () => {
  it('reads one translation per line, tolerating a code fence', () => {
    expect(
      parseTranslations('```json\n{"translations":["Living room","Fix leak"]}\n```', 2),
    ).toEqual(['Living room', 'Fix leak']);
  });
  it('rejects a wrong count, empty lines or non-JSON', () => {
    expect(parseTranslations('{"translations":["One"]}', 2)).toBeNull();
    expect(parseTranslations('{"translations":["One",""]}', 2)).toBeNull();
    expect(parseTranslations('Sorry, I cannot', 1)).toBeNull();
  });
});

describe('daily limiter', () => {
  const day1 = new Date('2026-11-19T15:00:00Z');
  it('allows 3 per visitor per Eastern day and refunds failures', () => {
    const limiter = createDailyTranslationLimiter(3, 12);
    expect(limiter.remaining('v1', 'ip1', day1)).toBe(3);
    expect(limiter.take('v1', 'ip1', day1)).toBe(true);
    expect(limiter.take('v1', 'ip1', day1)).toBe(true);
    limiter.refund('v1', 'ip1');
    expect(limiter.remaining('v1', 'ip1', day1)).toBe(2);
    expect(limiter.take('v1', 'ip1', day1)).toBe(true);
    expect(limiter.take('v1', 'ip1', day1)).toBe(true);
    expect(limiter.take('v1', 'ip1', day1)).toBe(false);
    // Midnight Eastern resets it (05:00 UTC in November).
    expect(limiter.remaining('v1', 'ip1', new Date('2026-11-20T05:30:00Z'))).toBe(3);
  });
  it('caps one IP even when the visitor id keeps changing', () => {
    const limiter = createDailyTranslationLimiter(3, 4);
    for (const visitor of ['a', 'b']) {
      expect(limiter.take(visitor, 'ip', day1)).toBe(true);
      expect(limiter.take(visitor, 'ip', day1)).toBe(true);
    }
    expect(limiter.take('c', 'ip', day1)).toBe(false);
  });
});

describe('translateDescriptions', () => {
  it('is unavailable without an API key', async () => {
    vi.stubEnv('ANTHROPIC_API_KEY', '');
    const fetchImpl = vi.fn();
    await expect(
      translateDescriptions(['Pintura de sala'], 'es', 'en', fetchImpl),
    ).resolves.toEqual({ ok: false, reason: 'unavailable' });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('sends the lines with the contractor rules and returns the translations', async () => {
    vi.stubEnv('ANTHROPIC_API_KEY', 'test-key');
    const fetchImpl = vi.fn(async () =>
      Response.json({
        content: [{ type: 'text', text: '{"translations":["Living room painting"]}' }],
      }),
    );
    const result = await translateDescriptions(['Pintura de sala'], 'es', 'en', fetchImpl);
    expect(result).toEqual({ ok: true, translations: ['Living room painting'] });
    const [, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    const body = JSON.parse(String(init.body));
    expect(body.model).toBe('claude-haiku-5-5');
    expect(body).not.toHaveProperty('temperature');
    expect(body.output_config).toEqual({ effort: 'low' });
    expect(body.messages[0].content).toContain('Pintura de sala');
    expect(body.system).toContain('Never change numbers, prices');
  });

  it('reports a failure when the service errors', async () => {
    vi.stubEnv('ANTHROPIC_API_KEY', 'test-key');
    const fetchImpl = vi.fn(async () => new Response('nope', { status: 500 }));
    await expect(translateDescriptions(['Hola'], 'es', 'en', fetchImpl)).resolves.toEqual({
      ok: false,
      reason: 'failed',
      upstream: 500,
      type: undefined,
    });
  });
});

describe('prompt', () => {
  it('names both languages and asks for JSON only', () => {
    const prompt = translationSystemPrompt('es', 'en');
    expect(prompt).toContain('from Spanish to English');
    expect(prompt).toContain('{"translations": [...]}');
    expect(prompt).toContain('liqueo/lique = leak');
  });
});
