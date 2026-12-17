// @polsia:user-owned — free-account fixes from the Dec 17, 2026 live test (D-1217-1/2, methods).

// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { invoiceIssuedAt } from '@/lib/business/free-account';
import {
  isEligibleForOutstandingTotals,
  projectInvoiceStatus,
} from '@/lib/business/invoice-status';
import { offlinePaymentRequestSchema } from '@/lib/contracts/invoice-payments';
import { DASHBOARD_COPY } from '@/lib/i18n/dashboard-copy';

const createdAt = new Date('2026-12-17T17:00:00.000Z');
const summary = { totalCents: 185_000, paidCents: 0, remainingCents: 185_000 };

describe('invoiceIssuedAt (D-1217-2)', () => {
  it('counts a saved free-account invoice as issued from the moment it is saved', () => {
    const issued = invoiceIssuedAt({ sentAt: null, createdAt, sourceDraft: { plan: 'free' } });
    expect(issued).toEqual(createdAt);
    const status = projectInvoiceStatus({
      sentAt: issued,
      firstViewedAt: null,
      dueDate: '2026-12-31',
      summary,
      now: new Date('2026-12-18T12:00:00.000Z'),
    });
    expect(status).toBe('sent');
    expect(isEligibleForOutstandingTotals(status)).toBe(true);
  });

  it('becomes overdue after the due date like any open invoice', () => {
    const status = projectInvoiceStatus({
      sentAt: invoiceIssuedAt({ sentAt: null, createdAt, sourceDraft: { plan: 'free' } }),
      firstViewedAt: null,
      dueDate: '2026-12-31',
      summary,
      now: new Date('2027-01-05T12:00:00.000Z'),
    });
    expect(status).toBe('overdue');
  });

  it('keeps unsent Pro invoices as drafts outside the totals', () => {
    expect(invoiceIssuedAt({ sentAt: null, createdAt, sourceDraft: { plan: 'pro' } })).toBeNull();
    expect(invoiceIssuedAt({ sentAt: null, createdAt, sourceDraft: {} })).toBeNull();
  });

  it('prefers the real sent or shared time when there is one', () => {
    const sentAt = new Date('2026-12-18T09:00:00.000Z');
    expect(invoiceIssuedAt({ sentAt, createdAt, sourceDraft: { plan: 'free' } })).toEqual(sentAt);
  });
});

describe('Mark paid methods', () => {
  it.each(['cash', 'check', 'zelle', 'venmo', 'cashApp', 'paypal', 'other'])(
    'accepts %s',
    (method) => {
      expect(offlinePaymentRequestSchema.safeParse({ method, mode: 'full' }).success).toBe(true);
    },
  );

  it('labels the new methods in English and Spanish', () => {
    for (const copy of [DASHBOARD_COPY.en.manualPayment, DASHBOARD_COPY.es.manualPayment]) {
      expect(copy.methodVenmo).toBe('Venmo');
      expect(copy.methodCashApp).toBe('Cash App');
      expect(copy.methodPaypal).toBe('PayPal');
    }
  });
});

describe('Free plan wording', () => {
  it('does not label the money-owed page as Pro', () => {
    expect(DASHBOARD_COPY.en.payments.kicker).toBe('PaidQuick');
    expect(DASHBOARD_COPY.es.payments.kicker).toBe('PaidQuick');
  });
});
