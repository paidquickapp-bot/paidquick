import { describe, expect, it } from 'vitest';
import {
  aggregateMoneyOwed,
  isSettledEventInUtcMonth,
  type MoneyOwedInvoiceInput,
  overdueDaysForDate,
} from '@/lib/business/money-owed';

const now = new Date('2026-10-07T12:00:00.000Z');

function invoice(
  id: string,
  dueDate: string,
  remainingCents: number,
  createdAt = `2026-10-0${id.length}T00:00:00.000Z`,
  status: MoneyOwedInvoiceInput['status'] = 'sent',
): MoneyOwedInvoiceInput {
  return { id, createdAt, dueDate, remainingCents, status };
}

describe('Money Owed aggregation', () => {
  it('counts only settled events in the current UTC month', () => {
    expect(
      isSettledEventInUtcMonth(
        { amountCents: 1000, settledAt: '2026-10-01T00:00:00.000Z', status: 'succeeded' },
        now,
      ),
    ).toBe(true);
    expect(
      isSettledEventInUtcMonth(
        { amountCents: 1000, settledAt: '2026-10-07T23:59:59.000Z', status: 'confirmed' },
        now,
      ),
    ).toBe(true);
    expect(
      isSettledEventInUtcMonth(
        { amountCents: 1000, settledAt: '2026-09-30T23:59:59.999Z', status: 'succeeded' },
        now,
      ),
    ).toBe(false);
    expect(
      isSettledEventInUtcMonth(
        { amountCents: 1000, settledAt: '2026-10-03T12:00:00.000Z', status: 'pending' },
        now,
      ),
    ).toBe(false);
    expect(
      isSettledEventInUtcMonth(
        { amountCents: 1000, settledAt: '2026-10-04T12:00:00.000Z', status: 'reported' },
        now,
      ),
    ).toBe(false);
  });

  it('calculates full and partial overdue balances while ignoring paid balances', () => {
    const result = aggregateMoneyOwed(
      [
        invoice('full', '2026-10-01', 5000),
        invoice('partial', '2026-10-03', 2500),
        invoice('paid', '2026-10-02', 0),
      ],
      {
        full: [{ amountCents: 0, settledAt: null, status: 'succeeded' }],
      },
      now,
    );

    expect(result.summary).toEqual({
      outstandingCents: 7500,
      overdueCents: 7500,
      paidThisMonthCents: 0,
    });
    expect(result.items.map((item) => [item.id, item.overdueDays])).toEqual([
      ['full', 6],
      ['partial', 4],
      ['paid', 5],
    ]);
  });

  it('reflects the reduced outstanding balance after a partial settlement', () => {
    const result = aggregateMoneyOwed(
      [invoice('partial-settlement', '2026-10-01', 7500)],
      {
        'partial-settlement': [
          { amountCents: 2500, settledAt: '2026-10-06T12:00:00.000Z', status: 'succeeded' },
        ],
      },
      now,
    );

    expect(result.summary).toEqual({
      outstandingCents: 7500,
      overdueCents: 7500,
      paidThisMonthCents: 2500,
    });
  });

  it('excludes invalid and future due dates from overdue totals', () => {
    const result = aggregateMoneyOwed(
      [invoice('invalid', 'not-a-date', 1000), invoice('future', '2026-10-08', 2000)],
      {},
      now,
    );

    expect(result.summary.overdueCents).toBe(0);
    expect(result.items.map((item) => item.id)).toEqual(['future', 'invalid']);
    expect(overdueDaysForDate('2026-02-30', now)).toBe(0);
  });

  it('uses deterministic tie ordering and keeps paid invoices last', () => {
    const result = aggregateMoneyOwed(
      [
        invoice('paid-first', '2026-01-01', 0),
        invoice('same-due-a', '2026-10-06', 1000),
        invoice('same-due-b', '2026-10-06', 2000),
        invoice('older', '2026-09-01', 3000),
        invoice('paid-second', '2026-01-02', 0),
      ],
      {},
      now,
    );

    expect(result.items.map((item) => item.id)).toEqual([
      'older',
      'same-due-a',
      'same-due-b',
      'paid-first',
      'paid-second',
    ]);
  });

  it('counts outstanding balances only for eligible hosted-invoice lifecycle states', () => {
    const result = aggregateMoneyOwed(
      [
        invoice('draft', '2026-10-01', 9000, undefined, 'draft'),
        invoice('sent', '2026-10-01', 1000, undefined, 'sent'),
        invoice('viewed', '2026-10-01', 2000, undefined, 'viewed'),
        invoice('partial', '2026-10-01', 3000, undefined, 'partial'),
        invoice('reported', '2026-10-01', 4000, undefined, 'payment-reported'),
        invoice('overdue', '2026-10-01', 5000, undefined, 'overdue'),
      ],
      {},
      now,
    );

    expect(result.summary.outstandingCents).toBe(10000);
    expect(result.summary.overdueCents).toBe(10000);
  });

  it('adds a draft invoice once when successful delivery changes it to sent', () => {
    const draftInvoice = invoice('converted', '2026-10-31', 12500, undefined, 'draft');
    const sentInvoice = { ...draftInvoice, status: 'sent' as const };

    const beforeSend = aggregateMoneyOwed([draftInvoice], {}, now);
    const afterSend = aggregateMoneyOwed([sentInvoice], {}, now);

    expect(beforeSend.summary.outstandingCents).toBe(0);
    expect(afterSend.summary.outstandingCents).toBe(12500);
    expect(afterSend.items).toHaveLength(1);
    expect(afterSend.items[0]?.id).toBe(draftInvoice.id);
  });
});
