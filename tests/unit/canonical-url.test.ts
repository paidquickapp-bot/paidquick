import { describe, expect, it } from 'vitest';
import { CANONICAL_ORIGIN, canonicalUrl } from '@/lib/business/canonical-url';

describe('PaidQuick canonical URLs', () => {
  it('uses the normalized www origin', () => {
    expect(CANONICAL_ORIGIN).toBe('https://www.paidquickapp.com');
    expect(canonicalUrl('/pro')).toBe('https://www.paidquickapp.com/pro');
    expect(canonicalUrl('pro')).toBe('https://www.paidquickapp.com/pro');
  });

  it('preserves opaque tokens, query strings, and hashes', () => {
    expect(
      canonicalUrl(
        '/invoice/xuS1AOLeJLEfLMv71fL_PDgZ5EUgfW_jUIbJU5pBfa8?payment=success&session_id={CHECKOUT_SESSION_ID}#payment',
      ),
    ).toBe(
      'https://www.paidquickapp.com/invoice/xuS1AOLeJLEfLMv71fL_PDgZ5EUgfW_jUIbJU5pBfa8?payment=success&session_id={CHECKOUT_SESSION_ID}#payment',
    );
  });

  it('rejects absolute URLs so callers cannot bypass the canonical origin', () => {
    expect(() => canonicalUrl('https://paidquickapp.com/invoice/token')).toThrow(
      'Canonical URL paths must be relative.',
    );
  });
});
