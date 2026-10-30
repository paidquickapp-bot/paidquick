import { describe, expect, it } from 'vitest';
import {
  CANONICAL_ORIGIN,
  canonicalUrl,
  hostedInvoicePath,
} from '@/lib/business/canonical-url';

describe('hosted invoice URL paths', () => {
  it('builds a canonical path for a normal base64url token', () => {
    const token = 'xuS1AOLeJLEfLMv71fL_PDgZ5EUgfW_jUIbJU5pBfa8';

    expect(canonicalUrl(hostedInvoicePath(token))).toBe(
      `${CANONICAL_ORIGIN}/invoice/${token}`,
    );
  });

  it('encodes reserved characters as one opaque path segment', () => {
    const token = 'legacy/token + %value';
    const path = hostedInvoicePath(token);

    expect(path).toBe('invoice/legacy%2Ftoken%20%2B%20%25value');
    expect(decodeURIComponent(path.slice('invoice/'.length))).toBe(token);
    expect(path).not.toContain('legacy/token');
  });

  it('does not double-decode a token that already contains escape syntax', () => {
    const token = 'legacy%2Ftoken';
    const path = hostedInvoicePath(token);

    expect(path).toBe('invoice/legacy%252Ftoken');
    expect(decodeURIComponent(path.slice('invoice/'.length))).toBe(token);
  });

  it('uses the same encoded segment for the token-scoped PDF route', () => {
    expect(hostedInvoicePath('legacy/token', 'pdf')).toBe(
      'api/invoices/legacy%2Ftoken/pdf',
    );
  });

  it('rejects an empty token instead of creating a broad link', () => {
    expect(() => hostedInvoicePath('  ')).toThrow('Hosted invoice token is required.');
  });
});
