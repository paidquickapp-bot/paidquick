import { describe, expect, it } from 'vitest';
import {
  buildReminderMessage,
  formatReminderDate,
  smsHref,
  whatsappHref,
} from '@/lib/business/reminder-messages';

const input = {
  businessName: 'Green Lawn Care',
  clientName: 'Maria',
  invoiceNumber: 'INV-1042',
  amount: '$490.00',
  dueDate: '2026-11-26',
  today: '2026-12-01',
};

describe('free reminder messages', () => {
  it('builds a friendly English reminder with the invoice details', () => {
    const text = buildReminderMessage('friendly', 'en', input);
    expect(text).toContain('Hi Maria,');
    expect(text).toContain('invoice INV-1042 for $490.00 is due Nov 26, 2026');
    expect(text.endsWith('Green Lawn Care')).toBe(true);
  });

  it('gives a 10-day deadline on the final notice', () => {
    expect(buildReminderMessage('final', 'en', input)).toContain('Please pay by Dec 11, 2026');
    expect(buildReminderMessage('final', 'es', input)).toContain(
      'a más tardar el 11 de diciembre de 2026',
    );
  });

  it('never sets the final deadline before the due date', () => {
    expect(buildReminderMessage('final', 'en', { ...input, today: '2026-11-12' })).toContain(
      'Please pay by Dec 6, 2026',
    );
  });

  it('builds Spanish messages', () => {
    const text = buildReminderMessage('firm', 'es', input);
    expect(text).toContain(
      'Hola Maria, la factura INV-1042 por $490.00 venció el 26 de noviembre de 2026',
    );
  });

  it('handles an empty draft without placeholders leaking', () => {
    const text = buildReminderMessage('friendly', 'en', {
      businessName: '',
      clientName: '',
      invoiceNumber: '',
      amount: '',
      dueDate: '',
    });
    expect(text).toBe(
      'Hi, just a friendly reminder that invoice is still open. Payment options are on the invoice. Let me know if you have any questions. Thank you!',
    );
    expect(text).not.toContain('undefined');
  });

  it('formats dates and share links', () => {
    expect(formatReminderDate('bad', 'en')).toBe('');
    expect(smsHref('a b')).toBe('sms:?&body=a%20b');
    expect(whatsappHref('hola')).toBe('https://wa.me/?text=hola');
  });
});
