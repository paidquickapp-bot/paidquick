import { describe, expect, it } from 'vitest';
import { projectLateFee } from '@/lib/business/invoice-late-fees';

const document = {
  title: 'INVOICE',
  meta: [{ label: 'Due date', value: '2026-10-01' }],
  lineItems: [{ description: 'Work', quantity: 1, unitAmountCents: 1999 }],
  totalCents: 1999,
};

const base = {
  document,
  sentAt: new Date('2026-09-01T00:00:00.000Z'),
  paidCents: 0,
  policy: { lateFeeEnabled: true, lateFeeDays: 7 },
};

describe('invoice late fees', () => {
  it('waits for the exact overdue-day boundary and uses UTC calendar days', () => {
    expect(
      projectLateFee({ ...base, now: new Date('2026-10-07T23:59:00.000Z') }).lateFeeCents,
    ).toBe(0);
    const result = projectLateFee({ ...base, now: new Date('2026-10-08T00:00:00.000Z') });
    expect(result.lateFeeCents).toBe(100);
    expect(result.document.totalCents).toBe(2099);
    expect(result.document.lineItems?.at(-1)?.description).toBe('Late fee (5%, 7 days overdue)');
  });

  it('excludes disabled, draft, paid, future, and invalid-date invoices', () => {
    const now = new Date('2026-10-20T00:00:00.000Z');
    expect(projectLateFee({ ...base, policy: { lateFeeEnabled: false }, now }).lateFeeCents).toBe(
      0,
    );
    expect(projectLateFee({ ...base, sentAt: null, now }).lateFeeCents).toBe(0);
    expect(projectLateFee({ ...base, paidCents: 1999, now }).lateFeeCents).toBe(0);
    expect(
      projectLateFee({
        ...base,
        document: { ...document, meta: [{ label: 'Due date', value: 'bad' }] },
        now,
      }).lateFeeCents,
    ).toBe(0);
    expect(
      projectLateFee({
        ...base,
        document: { ...document, meta: [{ label: 'Due date', value: '2026-10-30' }] },
        now,
      }).lateFeeCents,
    ).toBe(0);
  });

  it('is non-compounding and preserves the one-time fee on repeated projection', () => {
    const now = new Date('2026-10-20T00:00:00.000Z');
    const first = projectLateFee({ ...base, now });
    const second = projectLateFee({ ...base, document: first.document, now });
    expect(second.document.totalCents).toBe(first.document.totalCents);
    expect(second.lateFeeCents).toBe(first.lateFeeCents);
    expect(
      second.document.lineItems?.filter((line) => line.description.startsWith('Late fee')).length,
    ).toBe(1);
  });
});
