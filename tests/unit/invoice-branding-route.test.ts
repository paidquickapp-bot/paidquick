// @polsia:user-owned — default Pro invoice attribution policy coverage.
// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buildInvoiceDocument } from '@/lib/business/invoice';
import { invoiceBrandingResponseSchema } from '@/lib/contracts/invoice-branding';

const mocks = vi.hoisted(() => ({
  findUnique: vi.fn(),
  requireProAccess: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/db', () => ({
  prisma: { invoiceBrandingSettings: { findUnique: mocks.findUnique } },
}));
vi.mock('@/lib/business/pro-access', () => ({ requireProAccess: mocks.requireProAccess }));

import { GET } from '@/app/api/invoice-branding/route';

const previewDraft = {
  businessName: 'Sample Studio',
  businessContact: '',
  businessAddress: '',
  clientName: 'Sample Client',
  clientContact: '',
  clientAddress: '',
  invoiceNumber: 'INV-1001',
  issueDate: '2026-10-18',
  dueDate: '2026-11-01',
  taxRate: '0',
  notes: '',
  lineItems: [{ id: 'line-1', description: 'Design', quantity: '1', rate: '100' }],
};

describe('invoice branding route', () => {
  beforeEach(() => {
    mocks.findUnique.mockReset();
    mocks.requireProAccess.mockReset();
    mocks.requireProAccess.mockResolvedValue({ id: 'user-1', email: 'owner@example.test' });
  });

  it('enables attribution removal for an active Pro account without a saved setting', async () => {
    mocks.findUnique.mockResolvedValue(null);

    const response = await GET(new Request('https://paidquick.test/api/invoice-branding'));

    expect(response.status).toBe(200);
    const settings = invoiceBrandingResponseSchema.parse(await response.json());
    expect(settings).toMatchObject({
      invoiceAccentColor: null,
      logoDataUrl: null,
      hidePaidQuickFooter: true,
    });
    expect(
      buildInvoiceDocument(previewDraft, 'modern', settings).documentSpec.footer,
    ).not.toContain('Made with PaidQuick');
  });

  it('preserves an explicitly disabled Pro branding setting', async () => {
    mocks.findUnique.mockResolvedValue({
      invoiceAccentColor: null,
      logoDataUrl: null,
      hidePaidQuickFooter: false,
    });

    const response = await GET(new Request('https://paidquick.test/api/invoice-branding'));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({ hidePaidQuickFooter: false });
  });
});
