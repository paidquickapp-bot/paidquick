import { describe, expect, it } from 'vitest';
import {
  buildCashAppPaymentInstruction,
  buildPaymentMethodOptions,
  findUnresolvedPaymentPlaceholders,
  resolveInvoicePaymentText,
} from '@/lib/business/payment-links';

const base = {
  stripePaymentLink: null,
  paypal: null,
  venmo: null,
  cashApp: null,
  squarePaymentLink: null,
  zelle: null,
  bankTransfer: null,
  check: null,
};

describe('freelancer-owned payment links', () => {
  it('adds the outstanding USD amount to PayPal.Me', () => {
    const [method] = buildPaymentMethodOptions(
      { ...base, paypal: 'https://paypal.me/ada' },
      2500,
      'USD',
    );
    expect(method?.actionUrl).toBe('https://paypal.me/ada/25.00USD');
    expect(method?.prefillNote).toContain('outstanding USD amount');
  });

  it('does not add a USD amount to PayPal.Me for non-USD invoices', () => {
    const [method] = buildPaymentMethodOptions(
      { ...base, paypal: 'https://paypal.me/ada' },
      2500,
      'EUR',
    );
    expect(method?.actionUrl).toBe('https://paypal.me/ada');
    expect(method?.prefillNote).not.toContain('outstanding USD amount');
  });

  it('keeps static provider destinations unchanged', () => {
    const methods = buildPaymentMethodOptions(
      {
        ...base,
        stripePaymentLink: 'https://buy.example/pay?x=1',
        squarePaymentLink: 'https://squareup.com/pay/abc',
        venmo: 'https://venmo.com/ada',
        cashApp: 'https://cash.app/$ada?amount=25',
      },
      2500,
      'USD',
    );
    expect(methods[0]?.actionUrl).toBe('https://buy.example/pay?x=1');
    expect(methods[1]?.actionUrl).toBe('https://venmo.com/ada');
    expect(methods[2]?.actionUrl).toBe('https://cash.app/$ada?amount=25');
    expect(methods[3]?.actionUrl).toBe('https://squareup.com/pay/abc');
  });

  it('builds an amount-specific Cash App destination from a cashtag', () => {
    const [method] = buildPaymentMethodOptions(
      { ...base, cashApp: '$wallis35', zelle: 'Send to $your-cashtag; use [number].' },
      43400,
      'USD',
      'INV-001',
    );
    expect(method?.actionUrl).toBe('https://cash.app/$wallis35/434');
    expect(method?.value).toBe('$wallis35');
    expect(method?.prefillNote).toBe('Opens Cash App with the invoice amount filled in.');

    const zelle = buildPaymentMethodOptions(
      { ...base, cashApp: '$wallis35', zelle: 'Send to $your-cashtag; use [number].' },
      43400,
      'USD',
      'INV-001',
    ).find((item) => item.key === 'zelle');
    expect(zelle?.value).toBe('Send to $wallis35; use INV-001.');
  });

  it('builds Cash App quick-fill text from a saved cashtag and current invoice number', () => {
    const text = buildCashAppPaymentInstruction('$wallis35', 'INV-001');
    expect(text).toContain('$wallis35');
    expect(text).toContain('INV-001');
    expect(text).not.toContain('$your-cashtag');
    expect(text).not.toContain('[number]');
    expect(buildCashAppPaymentInstruction(null, 'INV-001')).toBeNull();
  });

  it('builds Cash App quick-fill text from a saved HTTPS destination', () => {
    const destination = 'https://cash.app/$wallis35';
    const text = buildCashAppPaymentInstruction(destination, 'INV-001');

    expect(text).toContain(`Send payment directly to: ${destination}`);
    expect(text).toContain('Include invoice INV-001 in the payment note.');
  });

  it('does not treat a non-Cash App HTTPS URL as a Cash App destination', () => {
    const [method] = buildPaymentMethodOptions(
      { ...base, cashApp: 'https://example.com/pay' },
      43400,
      'USD',
      'INV-001',
    );

    expect(method?.actionUrl).toBeNull();
  });

  it('preserves unresolved placeholders for delivery preflight to block', () => {
    const unresolved = resolveInvoicePaymentText(
      'Send to $your-cashtag and include [number].',
      'INV-004',
      null,
    );

    expect(unresolved).toContain('$your-cashtag');
    expect(unresolved).toContain('INV-004');
    expect(findUnresolvedPaymentPlaceholders([unresolved, '@your-venmo-username'])).toEqual([
      '$your-cashtag',
      '@your-venmo-username',
    ]);
  });

  it('uses instructions and no unsafe href for invalid destinations', () => {
    const methods = buildPaymentMethodOptions(
      { ...base, venmo: 'venmo @ada', zelle: 'ada@example.test' },
      2500,
      'USD',
    );
    expect(methods[0]?.actionUrl).toBeNull();
    expect(methods[1]?.actionUrl).toBeNull();
  });

  it('projects instruction anchors without provider prefill promises', () => {
    const [method] = buildPaymentMethodOptions(
      { ...base, bankTransfer: 'Account ending 1234' },
      2500,
      'USD',
    );
    expect(method?.key).toBe('bankTransfer');
    expect(method?.actionUrl).toBeNull();
    expect(method?.prefillNote).toContain('No provider URL prefill');
  });
});
