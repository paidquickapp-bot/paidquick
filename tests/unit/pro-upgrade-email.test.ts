// @polsia:user-owned — Pro upgrade email disclosure and unsubscribe coverage.
import { describe, expect, it } from 'vitest';
import {
  guestInvoiceFollowUpEmail,
  proUpgradeCampaignEmail,
} from '@/lib/business/guest-invoice-email';

describe('Pro upgrade campaign email', () => {
  it('labels the message as an upgrade communication and includes unsubscribe in HTML and text', () => {
    const unsubscribeUrl = 'https://www.paidquickapp.com/api/guest-invoice/unsubscribe?token=one.two';
    const email = proUpgradeCampaignEmail({ unsubscribeUrl });

    expect(email.subject).toContain('product update');
    expect(email.html).toContain('product/upgrade');
    expect(email.html).toContain(unsubscribeUrl);
    expect(email.text).toContain('product/upgrade');
    expect(email.text).toContain(`Unsubscribe from product emails: ${unsubscribeUrl}`);
    expect(email.text).toContain('two separate options');
    expect(email.text).toContain('$5/month Holiday subscription');
    expect(email.text).toContain('$39 one-time for your first year');
    expect(email.text).toContain('$90/year only if you choose');
    expect(email.text).toContain('Regular subscription prices are $9/month or $90/year.');
    expect(email.text).not.toMatch(/\$39 one-time.{0,120}then\s+\$5\/month/i);
  });

  it('uses the seven-day monthly offer in the consented invoice follow-up', () => {
    const email = guestInvoiceFollowUpEmail({
      step: 3,
      clientName: 'Sample Client',
      invoiceNumber: 'INV-1001',
      amountCents: 9000,
      dueDate: '2026-10-31',
      unsubscribeUrl: 'https://www.paidquickapp.com/unsubscribe/test',
    });

    expect(email.subject).toBe('Try PaidQuick Pro: 7 days free, no card needed');
    expect(email.text).toContain('two separate options');
    expect(email.text).toContain('$5/month Holiday subscription');
    expect(email.text).toContain('Regular subscription prices are $9/month or $90/year.');
  });
});
