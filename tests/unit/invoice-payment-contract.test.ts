import { describe, expect, it } from 'vitest';
import {
  fullOfflinePaymentResponseSchema,
  offlinePaymentRequestSchema,
  offlinePaymentResponseSchema,
  paymentReportRequestSchema,
} from '@/lib/contracts/invoice-payments';

describe('offline invoice payment contracts', () => {
  it('accepts each supported method and an optional reconciliation note', () => {
    for (const method of ['cash', 'check', 'zelle', 'other'] as const) {
      expect(
        offlinePaymentRequestSchema.parse({ amountCents: 2500, method, note: 'Reference 1042' }),
      ).toEqual({
        amountCents: 2500,
        method,
        note: 'Reference 1042',
      });
    }
    expect(
      offlinePaymentResponseSchema.parse({
        id: 'offline-payment-id',
        amountCents: 12500,
        method: 'check',
        note: null,
        paidAt: '2026-10-07T12:00:00.000Z',
        summary: {
          totalCents: 12500,
          paidCents: 12500,
          remainingCents: 0,
          pendingCents: 0,
          reportedCents: 0,
          status: 'paid',
        },
        status: 'paid',
      }).status,
    ).toBe('paid');
  });

  it('rejects unsupported methods and overlong notes', () => {
    expect(offlinePaymentRequestSchema.safeParse({ method: 'card' }).success).toBe(false);
    expect(
      offlinePaymentRequestSchema.safeParse({ method: 'cash', note: 'x'.repeat(501) }).success,
    ).toBe(false);
    expect(offlinePaymentRequestSchema.safeParse({ amountCents: 0, method: 'cash' }).success).toBe(
      false,
    );
    expect(offlinePaymentRequestSchema.safeParse({ amountCents: 1, method: 'cash' }).success).toBe(
      true,
    );
  });

  it('requires the full-settlement mode to derive its amount on the server', () => {
    expect(
      offlinePaymentRequestSchema.parse({
        mode: 'full',
        method: 'cash',
        note: 'Received in person',
      }),
    ).toEqual({ mode: 'full', method: 'cash', note: 'Received in person' });
    expect(
      offlinePaymentRequestSchema.safeParse({ mode: 'full', amountCents: 2500, method: 'cash' })
        .success,
    ).toBe(false);
  });

  it('accepts a typed already-paid result without inventing a payment row', () => {
    expect(
      fullOfflinePaymentResponseSchema.parse({
        result: 'already-paid',
        id: null,
        amountCents: 0,
        method: null,
        note: null,
        paidAt: null,
        summary: {
          totalCents: 12500,
          paidCents: 12500,
          remainingCents: 0,
          pendingCents: 0,
          reportedCents: 0,
          status: 'paid',
        },
        status: 'paid',
      }).result,
    ).toBe('already-paid');
  });
});

describe('hosted invoice payment report contracts', () => {
  it('accepts a partial report and trims its optional note', () => {
    expect(
      paymentReportRequestSchema.parse({
        amountCents: 2500,
        method: 'bankTransfer',
        note: '  Transfer reference 1042  ',
      }),
    ).toEqual({ amountCents: 2500, method: 'bankTransfer', note: 'Transfer reference 1042' });
  });

  it('rejects unsupported methods, under-minimum amounts, and long notes', () => {
    expect(paymentReportRequestSchema.safeParse({ amountCents: 99, method: 'cash' }).success).toBe(
      false,
    );
    expect(
      paymentReportRequestSchema.safeParse({ amountCents: 100, method: 'paypal' }).success,
    ).toBe(true);
    expect(
      paymentReportRequestSchema.safeParse({ method: 'paypal', note: 'x'.repeat(501) }).success,
    ).toBe(false);
  });
});
