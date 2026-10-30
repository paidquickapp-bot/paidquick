import { describe, expect, it } from 'vitest';
import { isPastDueDate, projectInvoiceStatus } from '@/lib/business/invoice-status';

const summary = { totalCents: 10000, paidCents: 0, remainingCents: 10000 };

describe('hosted invoice lifecycle status', () => {
  it('projects draft, sent, and viewed states', () => {
    const now = new Date('2026-10-10T00:00:00.000Z');
    expect(
      projectInvoiceStatus({
        sentAt: null,
        firstViewedAt: null,
        dueDate: '2026-10-20',
        summary,
        now,
      }),
    ).toBe('draft');
    expect(
      projectInvoiceStatus({
        sentAt: '2026-10-01T00:00:00.000Z',
        firstViewedAt: null,
        dueDate: '2026-10-20',
        summary,
        now,
      }),
    ).toBe('sent');
    expect(
      projectInvoiceStatus({
        sentAt: '2026-10-01T00:00:00.000Z',
        firstViewedAt: '2026-10-02T00:00:00.000Z',
        dueDate: '2026-10-20',
        summary,
        now,
      }),
    ).toBe('viewed');
  });

  it('prioritizes fully paid settlement and marks outstanding balances overdue', () => {
    expect(
      projectInvoiceStatus({
        sentAt: '2026-09-01T00:00:00.000Z',
        firstViewedAt: null,
        dueDate: '2026-09-10',
        summary: { ...summary, paidCents: 10000, remainingCents: 0 },
        now: new Date('2026-10-07T12:00:00.000Z'),
      }),
    ).toBe('paid');
    expect(
      projectInvoiceStatus({
        sentAt: '2026-09-01T00:00:00.000Z',
        firstViewedAt: null,
        dueDate: '2026-09-10',
        summary: { ...summary, paidCents: 2500, remainingCents: 7500 },
        now: new Date('2026-10-07T12:00:00.000Z'),
      }),
    ).toBe('overdue');
    expect(
      projectInvoiceStatus({
        sentAt: '2026-09-01T00:00:00.000Z',
        firstViewedAt: null,
        dueDate: '2026-09-10',
        summary,
        now: new Date('2026-10-07T12:00:00.000Z'),
      }),
    ).toBe('overdue');
  });

  it('projects a client report before the freelancer confirms it', () => {
    expect(
      projectInvoiceStatus({
        sentAt: '2026-10-01T00:00:00.000Z',
        firstViewedAt: null,
        dueDate: '2026-10-20',
        summary,
        reportStatus: 'reported',
      }),
    ).toBe('payment-reported');
  });

  it('keeps an invoice report awaiting verification visible even after its due date', () => {
    expect(
      projectInvoiceStatus({
        sentAt: '2026-10-01T00:00:00.000Z',
        firstViewedAt: null,
        dueDate: '2026-09-10',
        summary: { ...summary, paidCents: 2500, remainingCents: 7500 },
        reportStatus: 'reported',
        now: new Date('2026-10-07T12:00:00.000Z'),
      }),
    ).toBe('payment-reported');
  });

  it('projects a fully confirmed settlement as paid', () => {
    expect(
      projectInvoiceStatus({
        sentAt: '2026-10-01T00:00:00.000Z',
        firstViewedAt: null,
        dueDate: '2026-10-20',
        summary: { ...summary, paidCents: 10000, remainingCents: 0 },
        reportStatus: 'confirmed',
      }),
    ).toBe('paid');
  });

  it('does not mark an invoice overdue without a positive balance', () => {
    expect(
      projectInvoiceStatus({
        sentAt: '2026-09-01T00:00:00.000Z',
        firstViewedAt: null,
        dueDate: '2026-09-10',
        summary: { totalCents: 0, paidCents: 0, remainingCents: 0 },
        now: new Date('2026-10-07T12:00:00.000Z'),
      }),
    ).toBe('sent');
  });

  it('treats the due date as current through UTC midnight and rejects invalid dates', () => {
    expect(isPastDueDate('2026-10-07', new Date('2026-10-07T23:59:59.000Z'))).toBe(false);
    expect(isPastDueDate('2026-10-07', new Date('2026-10-08T00:00:00.000Z'))).toBe(true);
    expect(isPastDueDate('2026-02-30', new Date('2026-03-01T00:00:00.000Z'))).toBe(false);
    expect(isPastDueDate('the listed due date', new Date('2026-10-08T00:00:00.000Z'))).toBe(false);
    expect(
      projectInvoiceStatus({
        sentAt: '2026-10-01T00:00:00.000Z',
        firstViewedAt: null,
        dueDate: '2026-10-07',
        summary,
        now: new Date('2026-10-07T23:59:59.000Z'),
      }),
    ).toBe('sent');
    expect(
      projectInvoiceStatus({
        sentAt: '2026-10-01T00:00:00.000Z',
        firstViewedAt: null,
        dueDate: 'the listed due date',
        summary,
        now: new Date('2026-10-08T00:00:00.000Z'),
      }),
    ).toBe('sent');
  });
});
