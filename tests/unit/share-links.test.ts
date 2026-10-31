// @polsia:user-owned — WhatsApp / SMS share link builder.
import { describe, expect, it } from 'vitest';
import {
  buildShareMessage,
  buildSmsUrl,
  buildWhatsAppUrl,
  normalizeSharePhone,
} from '@/lib/business/share-links';

describe('normalizeSharePhone', () => {
  it('normalizes US numbers to 1XXXXXXXXXX', () => {
    expect(normalizeSharePhone('(305) 555-0142')).toBe('13055550142');
    expect(normalizeSharePhone('305.555.0142')).toBe('13055550142');
    expect(normalizeSharePhone('+1 305 555 0142')).toBe('13055550142');
    expect(normalizeSharePhone('1-305-555-0142')).toBe('13055550142');
  });

  it('keeps international numbers written with +', () => {
    expect(normalizeSharePhone('+52 55 1234 5678')).toBe('525512345678');
  });

  it('rejects emails, blanks and malformed numbers', () => {
    expect(normalizeSharePhone('client@example.com')).toBeNull();
    expect(normalizeSharePhone('')).toBeNull();
    expect(normalizeSharePhone(null)).toBeNull();
    expect(normalizeSharePhone('555-0142')).toBeNull();
    expect(normalizeSharePhone('call me')).toBeNull();
    expect(normalizeSharePhone('0123456789')).toBeNull();
  });
});

describe('share URLs', () => {
  const message = 'Hola María, aquí está tu factura #12 & más: https://x.test/i/abc?x=1';

  it('builds wa.me links with an encoded message', () => {
    expect(buildWhatsAppUrl(message)).toBe(`https://wa.me/?text=${encodeURIComponent(message)}`);
    expect(buildWhatsAppUrl(message, '305-555-0142')).toBe(
      `https://wa.me/13055550142?text=${encodeURIComponent(message)}`,
    );
    const url = new URL(buildWhatsAppUrl(message, 'not a phone'));
    expect(url.pathname).toBe('/');
    expect(url.searchParams.get('text')).toBe(message);
  });

  it('builds iOS/Android compatible sms: links', () => {
    expect(buildSmsUrl(message, '(305) 555-0142')).toBe(
      `sms:+13055550142?&body=${encodeURIComponent(message)}`,
    );
    expect(buildSmsUrl(message)).toBe(`sms:?&body=${encodeURIComponent(message)}`);
    expect(buildSmsUrl(message)).not.toContain(' ');
  });
});

describe('buildShareMessage', () => {
  it('writes the Spanish invoice message', () => {
    expect(
      buildShareMessage({
        kind: 'invoice',
        language: 'es',
        clientName: 'María',
        documentNumber: 'INV-1001',
        businessName: 'García Painting',
        total: '$1,250.00',
        link: 'https://paidquickapp.com/invoice/tok',
      }),
    ).toBe(
      'Hola María, aquí está tu factura INV-1001 de García Painting por $1,250.00. Puedes verla y pagarla aquí: https://paidquickapp.com/invoice/tok',
    );
  });

  it('writes the English estimate message and skips missing details', () => {
    expect(
      buildShareMessage({
        kind: 'estimate',
        language: 'en',
        documentNumber: 'EST-7',
        link: 'https://paidquickapp.com/estimate/tok',
      }),
    ).toBe(
      'Hi, here is your estimate EST-7. You can review and approve it here: https://paidquickapp.com/estimate/tok',
    );
  });

  it('uses "cotización" for Spanish estimates', () => {
    expect(
      buildShareMessage({
        kind: 'estimate',
        language: 'es',
        clientName: 'Luis',
        documentNumber: 'EST-7',
        total: '$300.00',
        link: 'https://x.test/e',
      }),
    ).toBe(
      'Hola Luis, aquí está tu cotización EST-7 por $300.00. Puedes revisarla y aprobarla aquí: https://x.test/e',
    );
  });
});
