// @polsia:user-owned — checks trial lifecycle copy and client email attribution.
import { describe, expect, it } from 'vitest';
import {
  estimateEmail,
  invoiceEmail,
  invoiceReminderEmail,
  proTrialDayOneEmail,
  proTrialDayThreeEmail,
  proTrialEndedEmail,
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

    expect(invoiceEmail({ ...invoice, trialAttribution: true }).text).toContain('Sent with PaidQuick');
    expect(estimateEmail({ ...estimate, trialAttribution: true }).text).toContain('Sent with PaidQuick');
    expect(invoiceReminderEmail({ ...reminder, trialAttribution: true }).text).toContain('Sent with PaidQuick');
    expect(invoiceEmail(invoice).text).not.toContain('Sent with PaidQuick');
    expect(estimateEmail(estimate).text).not.toContain('Sent with PaidQuick');
    expect(invoiceReminderEmail(reminder).text).not.toContain('Sent with PaidQuick');
  });

  it('includes the day-one guide, day-three tip, and current day-seven plan offer', () => {
    expect(proTrialDayOneEmail({ name: 'QA user' }).text).toContain('/help#trial-setup');
    expect(proTrialDayThreeEmail().text).toContain('A PaidQuick Pro tip for day three');
    expect(proTrialEndedEmail().text).toContain(
      'Pro monthly at $5/month, locked in for life while that subscription remains active',
    );
    expect(proTrialEndedEmail().text).toContain('$39 one-time for your first year');
  });
});
