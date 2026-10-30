// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  invoiceServiceCreateSchema,
  invoiceServiceListResponseSchema,
} from '@/lib/contracts/invoice-services';

describe('invoice service contracts', () => {
  it('accepts an empty list and a first-item create payload without an id', () => {
    expect(invoiceServiceListResponseSchema.safeParse({ items: [] }).success).toBe(true);
    expect(
      invoiceServiceCreateSchema.safeParse({
        name: 'Monthly bookkeeping',
        description: 'Bookkeeping and monthly reporting',
        rateCents: 15000,
      }).success,
    ).toBe(true);
  });

  it('rejects blank names and descriptions', () => {
    expect(
      invoiceServiceCreateSchema.safeParse({
        name: '',
        description: 'Valid description',
        rateCents: 100,
      }).success,
    ).toBe(false);
    expect(
      invoiceServiceCreateSchema.safeParse({
        name: 'Valid name',
        description: '   ',
        rateCents: 100,
      }).success,
    ).toBe(false);
  });

  it('rejects negative and over-maximum rates', () => {
    const validFields = { name: 'Design', description: 'Website design' };
    expect(invoiceServiceCreateSchema.safeParse({ ...validFields, rateCents: -1 }).success).toBe(
      false,
    );
    expect(
      invoiceServiceCreateSchema.safeParse({ ...validFields, rateCents: 100_000_001 }).success,
    ).toBe(false);
  });
});
