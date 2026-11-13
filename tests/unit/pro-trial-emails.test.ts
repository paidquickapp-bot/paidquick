// @polsia:user-owned — checks trial lifecycle copy and client email attribution.
import { describe, expect, it } from 'vitest';
import {
  estimateEmail,
  invoiceEmail,
  invoiceReminderEmail,
  proTrialDayOneEmail,
  proTrialDayThreeEmail,
  proTrialEndedEmail,
  proTrialEndsSoonEmail,
  proTrialEndsTomorrowEmail,
} from '@/lib/email/templates';

describe('PaidQuick trial emails', () => {
  it('adds the trial attribution to client emails and leaves it off for paid emails', () => {
    const invoice = {
      senderName: 'QA business',
      clientName: 'QA client',
      invoiceNumber: 'QA-INV-1',
      amountCents: 10000,
      dueDate: '2026-11-08',
      hostedUrl: 'https://paidquick.example/invoice/qa-token',
      pdfUrl: 'https://paidquick.example/invoice/qa-token/pdf',
    };
    const estimate = {
      senderName: 'QA business',
      clientName: 'QA client',
      estimateNumber: 'QA-EST-1',
      amountCents: 10000,
      depositCents: null,
      reviewUrl: 'https://paidquick.example/estimate/qa-token',
    };
    const reminder = {
      kind: 'due' as const,
      senderName: 'QA business',
      clientName: 'QA client',
      invoiceNumber: 'QA-INV-1',
      amountCents: 10000,
      dueDate: '2026-11-08',
      hostedUrl: invoice.hostedUrl,
      optOutUrl: 'https://paidquick.example/opt-out/qa-token',
      subjectTemplate: 'Invoice reminder',
      bodyTemplate: 'Please review the balance.',
    };

    expect(invoiceEmail({ ...invoice, trialAttribution: true }).text).toContain(
      'Sent with PaidQuick',
    );
    expect(estimateEmail({ ...estimate, trialAttribution: true }).text).toContain(
      'Sent with PaidQuick',
    );
    expect(invoiceReminderEmail({ ...reminder, trialAttribution: true }).text).toContain(
      'Sent with PaidQuick',
    );
    expect(invoiceEmail(invoice).text).not.toContain('Sent with PaidQuick');
    expect(estimateEmail(estimate).text).not.toContain('Sent with PaidQuick');
    expect(invoiceReminderEmail(reminder).text).not.toContain('Sent with PaidQuick');
  });

  it('includes the day-one link guide, day-three tap-to-pay tip, and current day-seven plan offer', () => {
    const dayOne = proTrialDayOneEmail({ name: 'QA user' });
    expect(dayOne.subject).toBe('Send your first invoice link with PaidQuick Pro');
    expect(dayOne.text).toContain('Tap "Email invoice"');
    expect(dayOne.text).toContain('"Send by WhatsApp"');
    expect(dayOne.text).toContain('https://www.paidquickapp.com/invoice');
    expect(dayOne.text).toContain('/help#send-invoice');

    const dayThree = proTrialDayThreeEmail();
    expect(dayThree.text).toContain('Let clients pay you in one tap');
    expect(dayThree.text).toContain('Pay Now destinations');
    expect(dayThree.text).toContain('Venmo username');
    expect(dayThree.text).toContain('Cash App $cashtag');
    expect(dayThree.text).toContain('https://www.paidquickapp.com/dashboard#settings');
    expect(proTrialEndedEmail().text).toContain(
      'Pick up Pro anytime for $5/month, or $39/year paid once — save 35% vs monthly, no auto-renew.',
    );
  });

  it('sends a trial-ends-tomorrow email with current pricing for 7- and 14-day trials', () => {
    const endsAt = new Date('2026-11-08T12:00:00.000Z');
    const seven = proTrialEndsTomorrowEmail({ endsAt });
    const fourteen = proTrialEndsTomorrowEmail({ endsAt, trialDays: 14 });

    expect(seven.subject).toBe('Your PaidQuick Pro trial ends tomorrow');
    expect(seven.text).toContain('Your 7-day free trial ends on');
    expect(fourteen.text).toContain('Your 14-day free trial ends on');
    expect(seven.text).toContain('$5/month, or $39/year paid once (save 35%, no auto-renew)');
    expect(seven.html).toContain('https://www.paidquickapp.com/upgrade');
  });

  it('keeps retired offers out of every trial lifecycle email', () => {
    const texts = [
      proTrialDayOneEmail({ name: 'QA user', trialDays: 14 }),
      proTrialDayThreeEmail({ trialDays: 14 }),
      proTrialEndsTomorrowEmail({ endsAt: new Date('2026-11-08T12:00:00.000Z'), trialDays: 14 }),
      proTrialEndedEmail({ trialDays: 14 }),
    ].map((email) => `${email.subject}\n${email.text}`);

    for (const text of texts) {
      expect(text).not.toMatch(/\$9\b/);
      expect(text).not.toMatch(/holiday/i);
      expect(text).not.toMatch(/3 free/i);
      expect(text).not.toMatch(/PDF by email/i);
      expect(text).not.toMatch(/for life/i);
      expect(text).not.toContain('7-day');
    }
  });

  it('sends a truthful last-days countdown: Pro pauses, saved data stays, no deletion claim', () => {
    const endsAt = new Date('2026-11-20T15:00:00.000Z');
    const three = proTrialEndsSoonEmail({
      endsAt,
      trialDays: 7,
      now: new Date('2026-11-17T16:00:00.000Z'),
    });
    expect(three.subject).toBe('Your PaidQuick Pro trial ends in 3 days');
    expect(three.text).toContain('stay saved');
    expect(three.text).toContain('$5/month');
    expect((three.text ?? '').toLowerCase()).not.toMatch(/delete|lose all|erase/);
    const two = proTrialEndsSoonEmail({ endsAt, now: new Date('2026-11-18T16:00:00.000Z') });
    expect(two.subject).toBe('Your PaidQuick Pro trial ends in 2 days');
    const late = proTrialEndsSoonEmail({ endsAt, now: new Date('2026-11-20T10:00:00.000Z') });
    expect(late.subject).toBe('Your PaidQuick Pro trial ends tomorrow');
  });
});
