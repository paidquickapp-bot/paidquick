import { describe, expect, it } from 'vitest';
import {
  addInvoiceDays,
  dueDateForPaymentTerms,
  formatInvoiceNumber,
  invoicePaymentTermsLabel,
  nextUnusedInvoiceSequence,
  normalizeInvoiceDefaults,
  paymentTermsDaysBetween,
  resolveInvoiceDueDate,
} from '@/lib/business/invoice-defaults';

describe('invoice defaults', () => {
  it('adds calendar days without local timezone drift', () => {
    expect(addInvoiceDays('2026-10-07', 14)).toBe('2026-10-21');
    expect(addInvoiceDays('2026-10-07', 30)).toBe('2026-11-06');
    expect(addInvoiceDays('2026-10-07', 0)).toBe('2026-10-07');
    expect(addInvoiceDays('2026-12-25', 7)).toBe('2027-01-01');
  });

  it('preserves a valid individual due date and defaults missing or invalid dates', () => {
    expect(resolveInvoiceDueDate('2026-11-30', '2026-10-07', 30)).toBe('2026-11-30');
    expect(resolveInvoiceDueDate('', '2026-10-07', 30)).toBe('2026-11-06');
    expect(resolveInvoiceDueDate('2026-02-30', '2026-02-01', 14)).toBe('2026-02-15');
  });

  it('formats short sequences with a three-digit minimum', () => {
    expect(formatInvoiceNumber('inv', 1)).toBe('INV-001');
    expect(formatInvoiceNumber('PAID', 1042)).toBe('PAID-1042');
  });

  it('starts after the highest existing number for a prefix', () => {
    expect(nextUnusedInvoiceSequence('INV', ['INV-001', 'INV-009', 'OTHER-100'])).toBe(10);
    expect(nextUnusedInvoiceSequence('INV', ['INV-001'], 12)).toBe(12);
  });

  it('assigns the first default number when an account has no invoices', () => {
    const sequence = nextUnusedInvoiceSequence('INV', []);

    expect(formatInvoiceNumber('INV', sequence)).toBe('INV-001');
  });

  it('continues sequentially after existing numbers', () => {
    expect(nextUnusedInvoiceSequence('INV', ['INV-001', 'INV-002'])).toBe(3);
  });

  it('preserves custom prefixes while skipping a stale counter', () => {
    const sequence = nextUnusedInvoiceSequence('paid', ['PAID-001', 'PAID-007'], 2);

    expect(formatInvoiceNumber('paid', sequence)).toBe('PAID-008');
  });

  it('advances beyond the highest assigned sequence when records contain gaps', () => {
    const sequence = nextUnusedInvoiceSequence('INV', ['INV-001', 'INV-003'], 2);

    expect(formatInvoiceNumber('INV', sequence)).toBe('INV-004');
  });

  it('does not treat legacy date-based document numbers as a sequence high-water mark', () => {
    const sequence = nextUnusedInvoiceSequence('EST', ['EST-20261025', 'EST-1001'], 1001);

    expect(formatInvoiceNumber('EST', sequence)).toBe('EST-1002');
  });

  it('never returns an exact existing legacy number even when the saved counter points at it', () => {
    const sequence = nextUnusedInvoiceSequence('EST', ['EST-20261025'], 20_261_025);

    expect(formatInvoiceNumber('EST', sequence)).toBe('EST-20261026');
  });

  it('normalizes unsafe or incomplete stored defaults safely', () => {
    expect(normalizeInvoiceDefaults({ numberPrefix: ' paid ', nextSequence: 0 })).toEqual({
      numberPrefix: 'PAID',
      nextSequence: 1,
      estimateNumberPrefix: 'EST',
      estimateNextSequence: 1001,
      paymentTermsDays: 14,
      defaultNotes: '',
      timeZone: null,
      lateFeeEnabled: false,
      lateFeeDays: 7,
    });
    expect(normalizeInvoiceDefaults(null)).toEqual({
      numberPrefix: 'INV',
      nextSequence: 1,
      estimateNumberPrefix: 'EST',
      estimateNextSequence: 1001,
      paymentTermsDays: 14,
      defaultNotes: '',
      timeZone: null,
      lateFeeEnabled: false,
      lateFeeDays: 7,
    });
  });

  it('keeps zero-day terms and clamps out-of-range stored terms', () => {
    expect(normalizeInvoiceDefaults({ paymentTermsDays: 0 }).paymentTermsDays).toBe(0);
    expect(normalizeInvoiceDefaults({ paymentTermsDays: 365 }).paymentTermsDays).toBe(365);
    expect(normalizeInvoiceDefaults({ paymentTermsDays: -1 }).paymentTermsDays).toBe(14);
    expect(normalizeInvoiceDefaults({ paymentTermsDays: 400 }).paymentTermsDays).toBe(365);
  });

  it('keeps a valid saved reminder timezone and drops an invalid one', () => {
    expect(normalizeInvoiceDefaults({ timeZone: ' America/Los_Angeles ' }).timeZone).toBe(
      'America/Los_Angeles',
    );
    expect(normalizeInvoiceDefaults({ timeZone: 'Not/A_Timezone' }).timeZone).toBeNull();
  });

  it('labels supported and custom terms and recalculates due dates', () => {
    expect(invoicePaymentTermsLabel(0)).toBe('Due on receipt');
    expect(invoicePaymentTermsLabel(7)).toBe('Net 7');
    expect(invoicePaymentTermsLabel(15)).toBe('Net 15');
    expect(invoicePaymentTermsLabel(30)).toBe('Net 30');
    expect(invoicePaymentTermsLabel(14)).toBe('Custom — 14 days');
    expect(dueDateForPaymentTerms('2026-10-07', 15)).toBe('2026-10-22');
    expect(paymentTermsDaysBetween('2026-10-07', '2026-10-22')).toBe(15);
  });
});
