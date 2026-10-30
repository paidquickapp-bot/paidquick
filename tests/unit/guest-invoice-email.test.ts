import { describe, expect, it } from 'vitest';
import {
  guestInvoiceConfirmationEmail,
} from '@/lib/business/guest-invoice-email';
import { CANONICAL_ORIGIN } from '@/lib/business/canonical-url';

describe('guest invoice confirmation email links', () => {
  it('preserves confirmation and recovery tokens in HTML and plain-text email links', () => {
    const confirmationToken = 'synthetic-confirmation-token-123456789012345678';
    const requestToken = 'synthetic-request-token-123456789012345678';
    const query = new URLSearchParams({ token: confirmationToken, request: requestToken });
    const confirmationUrl = `${CANONICAL_ORIGIN}/api/guest-invoice/confirm?${query.toString()}`;
    const email = guestInvoiceConfirmationEmail(confirmationUrl);
    const htmlLink = email.html.match(/href="([^"]+)"/)?.[1];

    expect(email.subject).toBe('Confirm your PaidQuick invoice PDF');
    expect(htmlLink).toBe(confirmationUrl.replaceAll('&', '&amp;'));
    expect(email.text).toContain(confirmationUrl);
    expect(new URL(confirmationUrl).searchParams.get('token')).toBe(confirmationToken);
    expect(new URL(confirmationUrl).searchParams.get('request')).toBe(requestToken);
  });
});
