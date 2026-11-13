// @polsia:user-owned — Pro change order rules: totals, numbering, decisions, invoice merge.
import { describe, expect, it } from 'vitest';
import {
  type ChangeOrderForTotals,
  canAddChangeOrder,
  canDeleteChangeOrder,
  canSendChangeOrder,
  changeOrderAmountCents,
  changeOrderForTotals,
  changeOrderTotals,
  discountOption,
  mergeChangeOrdersIntoDraft,
  nextChangeOrderNumber,
  resolveChangeOrderDecision,
  revisedJobTotalCents,
  validateChangeOrderAgainstJob,
  validateChangeOrderDeposit,
} from '@/lib/business/change-order';
import {
  buildInvoiceDocument,
  calculateInvoiceTotals,
  type InvoiceDraft,
} from '@/lib/business/invoice';
import { changeOrderCreateRequestSchema } from '@/lib/contracts/change-order';

const draft: InvoiceDraft = {
  businessName: 'Rivera Remodeling',
  businessContact: 'owner@example.test',
  businessAddress: 'Austin, TX',
  clientName: 'Acme Co.',
  clientContact: 'client@example.test',
  clientAddress: 'Dallas, TX',
  invoiceNumber: 'EST-1001',
  issueDate: '2026-11-01',
  dueDate: '2026-11-15',
  taxRate: '0',
  notes: 'Thanks!',
  lineItems: [{ id: 'line-1', description: 'Bathroom tile', quantity: '1', rate: '1000.00' }],
};

function order(
  id: string,
  number: string,
  status: string,
  lines: ChangeOrderForTotals['lines'],
): ChangeOrderForTotals {
  return { id, number, status, lines };
}

describe('change order amounts and numbering', () => {
  it('sums lines in cents, negative for removed work', () => {
    expect(
      changeOrderAmountCents([
        { description: 'Extra fan', quantity: 2, rateCents: 12_550 },
        { description: 'Skip trim', quantity: 1, rateCents: -5_000 },
      ]),
    ).toBe(20_100);
    expect(
      changeOrderAmountCents([{ description: 'Half hour', quantity: 0.5, rateCents: 333 }]),
    ).toBe(167);
  });

  it('numbers sequentially per estimate past the highest existing number', () => {
    expect(nextChangeOrderNumber([])).toBe('CO-1');
    expect(nextChangeOrderNumber(['CO-1', 'CO-2'])).toBe('CO-3');
    expect(nextChangeOrderNumber(['CO-4', 'CO-2', 'junk'])).toBe('CO-5');
  });

  it('parses stored Json lines and rejects malformed rows', () => {
    expect(
      changeOrderForTotals({
        id: 'co-1',
        number: 'CO-1',
        status: 'approved',
        lines: [{ description: 'Fan', quantity: 1, rateCents: 100 }],
      }).lines,
    ).toHaveLength(1);
    expect(() =>
      changeOrderForTotals({ id: 'x', number: 'CO-1', status: 'draft', lines: [{ nope: 1 }] }),
    ).toThrow();
  });

  it('validates create requests', () => {
    expect(
      changeOrderCreateRequestSchema.safeParse({
        reason: 'Client added a fan',
        lines: [{ description: 'Fan', quantity: 1, rateCents: -500 }],
      }).success,
    ).toBe(true);
    expect(changeOrderCreateRequestSchema.safeParse({ reason: '', lines: [] }).success).toBe(false);
    expect(
      changeOrderCreateRequestSchema.safeParse({
        reason: 'x',
        lines: [{ description: 'Fan', quantity: 0, rateCents: 100 }],
      }).success,
    ).toBe(false);
    expect(
      changeOrderCreateRequestSchema.safeParse({
        reason: 'x',
        lines: [{ description: 'Fan', quantity: 1.23456, rateCents: 100 }],
      }).success,
    ).toBe(false);
  });
});

describe('change order state machine', () => {
  it('only attaches to accepted, not-yet-invoiced estimates', () => {
    expect(canAddChangeOrder('accepted')).toBe(true);
    for (const status of ['draft', 'sent', 'rejected', 'converted', 'cancelled']) {
      expect(canAddChangeOrder(status)).toBe(false);
    }
  });

  it('sends drafts and re-sends sent ones while the job is open', () => {
    expect(canSendChangeOrder('draft', 'accepted')).toBe(true);
    expect(canSendChangeOrder('sent', 'accepted')).toBe(true);
    expect(canSendChangeOrder('approved', 'accepted')).toBe(false);
    expect(canSendChangeOrder('draft', 'converted')).toBe(false);
  });

  it('deletes drafts only', () => {
    expect(canDeleteChangeOrder('draft')).toBe(true);
    expect(canDeleteChangeOrder('sent')).toBe(false);
    expect(canDeleteChangeOrder('approved')).toBe(false);
  });

  it('records one final decision, only while sent and the job is open', () => {
    expect(resolveChangeOrderDecision('sent', 'accepted', 'approved')).toEqual({
      kind: 'ok',
      decision: 'approved',
    });
    expect(resolveChangeOrderDecision('sent', 'accepted', 'rejected')).toEqual({
      kind: 'ok',
      decision: 'rejected',
    });
    expect(resolveChangeOrderDecision('approved', 'accepted', 'rejected')).toEqual({
      kind: 'already',
    });
    expect(resolveChangeOrderDecision('rejected', 'accepted', 'approved')).toEqual({
      kind: 'already',
    });
    expect(resolveChangeOrderDecision('draft', 'accepted', 'approved')).toEqual({
      kind: 'already',
    });
    expect(resolveChangeOrderDecision('sent', 'converted', 'approved')).toEqual({
      kind: 'closed',
    });
  });
});

describe('change order totals', () => {
  const co1 = order('a', 'CO-1', 'approved', [
    { description: 'Extra fan', quantity: 1, rateCents: 20_000 },
  ]);
  const co2 = order('b', 'CO-2', 'sent', [
    { description: 'Niche shelf', quantity: 2, rateCents: 15_000 },
  ]);
  const declined = order('c', 'CO-3', 'rejected', [
    { description: 'Heated floor', quantity: 1, rateCents: 90_000 },
  ]);

  it('new total = estimate + approved change orders + this one', () => {
    const totals = changeOrderTotals({ draft, changeOrders: [co1, co2, declined], current: co2 });
    expect(totals).toMatchObject({
      originalTotalCents: 100_000,
      previousTotalCents: 120_000,
      changeTotalCents: 30_000,
      newTotalCents: 150_000,
    });
  });

  it('ignores declined and pending change orders in the revised total', () => {
    expect(revisedJobTotalCents(draft, [co1, co2, declined])).toBe(120_000);
  });

  it('applies the estimate tax rate to the change', () => {
    const taxed = { ...draft, taxRate: '10' };
    const totals = changeOrderTotals({ draft: taxed, changeOrders: [co2], current: co2 });
    expect(totals.originalTotalCents).toBe(110_000);
    expect(totals.changeTotalCents).toBe(33_000);
    expect(totals.newTotalCents).toBe(143_000);
    expect(totals.taxRatePercent).toBe(10);
  });

  it('keeps the previous total for a declined change order', () => {
    const totals = changeOrderTotals({ draft, changeOrders: [co1, declined], current: declined });
    expect(totals.newTotalCents).toBe(120_000);
    expect(totals.changeTotalCents).toBe(90_000);
  });

  it('lowers the total for removed work and blocks going below zero', () => {
    const credit = order('d', 'CO-4', 'sent', [
      { description: 'Skip grout sealing', quantity: 1, rateCents: -25_000 },
    ]);
    expect(changeOrderTotals({ draft, changeOrders: [credit], current: credit })).toMatchObject({
      changeTotalCents: -25_000,
      newTotalCents: 75_000,
    });
    expect(
      validateChangeOrderAgainstJob({
        draft,
        changeOrders: [],
        lines: [{ description: 'Remove all', quantity: 1, rateCents: -100_001 }],
      }),
    ).toMatch(/cannot be more/);
    expect(
      validateChangeOrderAgainstJob({
        draft,
        changeOrders: [co1],
        lines: [{ description: 'Remove most', quantity: 1, rateCents: -110_000 }],
      }),
    ).toBeNull();
  });
});

describe('invoice conversion merge', () => {
  it('adds approved change-order lines after the estimate lines with a clear label', () => {
    const merged = mergeChangeOrdersIntoDraft(draft, [
      order('b', 'CO-2', 'approved', [
        { description: 'Niche shelf', quantity: 2, rateCents: 15_000 },
      ]),
      order('a', 'CO-1', 'approved', [
        { description: 'Extra fan', quantity: 1.5, rateCents: 12_345 },
      ]),
      order('c', 'CO-3', 'rejected', [{ description: 'Heated floor', quantity: 1, rateCents: 1 }]),
      order('d', 'CO-4', 'sent', [{ description: 'Pending', quantity: 1, rateCents: 1 }]),
    ]);
    expect(merged.discountCents).toBe(0);
    expect(merged.draft.notes).toBe('Thanks!');
    expect(merged.draft.lineItems.map((line) => line.description)).toEqual([
      'Bathroom tile',
      'Change order CO-1: Extra fan',
      'Change order CO-2: Niche shelf',
    ]);
    expect(merged.draft.lineItems[1]).toMatchObject({ quantity: '1.5', rate: '123.45' });
    expect(calculateInvoiceTotals(merged.draft).totalCents).toBe(100_000 + 18_518 + 30_000);
  });

  it('turns removed work into a discount itemised in the notes, taxed like the estimate', () => {
    const taxed = { ...draft, taxRate: '10' };
    const changes = [
      order('a', 'CO-1', 'approved', [
        { description: 'Extra fan', quantity: 1, rateCents: 20_000 },
        { description: 'Skip trim', quantity: 1, rateCents: -5_000 },
      ]),
    ];
    const merged = mergeChangeOrdersIntoDraft(taxed, changes);
    expect(merged.discountCents).toBe(5_000);
    expect(discountOption(merged.discountCents)).toBe('50.00');
    expect(merged.draft.notes).toContain('Change order CO-1: Skip trim (-$50.00)');
    const document = buildInvoiceDocument(merged.draft, 'classic', undefined, {
      currency: 'USD',
      discount: discountOption(merged.discountCents),
      logoDataUrl: null,
    });
    expect(document.totals.totalCents).toBe(126_500);
    expect(document.totals.totalCents).toBe(revisedJobTotalCents(taxed, changes));
  });

  it('leaves the draft untouched when nothing was approved', () => {
    const merged = mergeChangeOrdersIntoDraft(draft, []);
    expect(merged.draft).toEqual(draft);
    expect(discountOption(merged.discountCents)).toBe('');
  });
});

describe('change order deposits', () => {
  it('allows no deposit, or a deposit up to the added cost', () => {
    expect(validateChangeOrderDeposit(null, 10_000)).toBeNull();
    expect(validateChangeOrderDeposit(undefined, -5_000)).toBeNull();
    expect(validateChangeOrderDeposit(5_000, 10_000)).toBeNull();
    expect(validateChangeOrderDeposit(10_000, 10_000)).toBeNull();
  });

  it('rejects a deposit above the change or on a change that removes work', () => {
    expect(validateChangeOrderDeposit(10_001, 10_000)).toBe(
      'The deposit cannot be more than this change.',
    );
    expect(validateChangeOrderDeposit(1_000, -2_000)).toBe(
      'A deposit can only be asked for when the change adds cost.',
    );
    expect(validateChangeOrderDeposit(1_000, 0)).toBe(
      'A deposit can only be asked for when the change adds cost.',
    );
  });
});
