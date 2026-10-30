// @polsia:user-owned — saved-service draft selection coverage.

// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { buildInvoiceDocument } from '@/lib/business/invoice';
import { applySavedServiceToLine } from '@/lib/business/invoice-services';

describe('saved invoice service draft behavior', () => {
  it('applies description, rate, and default quantity to a new draft line only', () => {
    const line = { id: 'line-1', description: 'Old work', quantity: '3', rate: '90.00' };
    const service = {
      id: 'service-1',
      name: 'Monthly bookkeeping',
      description: 'Bookkeeping and monthly reporting',
      rateCents: 15_000,
      createdAt: '2026-10-01T12:00:00.000Z',
      updatedAt: '2026-10-01T12:00:00.000Z',
    };

    expect(applySavedServiceToLine(line, service)).toEqual({
      id: 'line-1',
      description: 'Bookkeeping and monthly reporting',
      quantity: '1',
      rate: '150.00',
    });
    expect(line).toEqual({ id: 'line-1', description: 'Old work', quantity: '3', rate: '90.00' });
  });

  it('leaves an existing document unchanged while the selected draft builds new submission values', () => {
    const line = { id: 'line-1', description: 'Old work', quantity: '3', rate: '90.00' };
    const service = {
      id: 'service-1',
      name: 'Monthly bookkeeping',
      description: 'Bookkeeping and monthly reporting',
      rateCents: 15_000,
      createdAt: '2026-10-01T12:00:00.000Z',
      updatedAt: '2026-10-01T12:00:00.000Z',
    };
    const draft = {
      businessName: 'Studio',
      businessContact: '',
      businessAddress: '',
      clientName: 'Client',
      clientContact: 'client@example.test',
      clientAddress: '',
      invoiceNumber: 'INV-1',
      issueDate: '2026-10-18',
      dueDate: '2026-11-01',
      taxRate: '0',
      notes: '',
      lineItems: [line],
    };

    const existingDocument = buildInvoiceDocument(draft, 'classic');
    const selectedDraft = { ...draft, lineItems: [applySavedServiceToLine(line, service)] };
    const newDocument = buildInvoiceDocument(selectedDraft, 'classic');

    expect(existingDocument.documentSpec.lineItems).toEqual([
      { description: 'Old work', quantity: 3, unitAmountCents: 9_000 },
    ]);
    expect(existingDocument.documentSpec.totalCents).toBe(27_000);
    expect(newDocument.documentSpec.lineItems).toEqual([
      { description: 'Bookkeeping and monthly reporting', quantity: 1, unitAmountCents: 15_000 },
    ]);
    expect(newDocument.documentSpec.totalCents).toBe(15_000);
  });
});
