// @polsia:user-owned — focused Pro invoice PDF attribution coverage.
// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  brandingFindUnique: vi.fn(),
  completeUsage: vi.fn(),
  getSessionUser: vi.fn(),
  holidayPurchaseFindUnique: vi.fn(),
  hasProEntitlement: vi.fn(),
  proTrialFindUnique: vi.fn(),
  releaseUsage: vi.fn(),
  renderDocumentPdf: vi.fn(),
  reserveUsage: vi.fn(),
  qaAccountFindUnique: vi.fn(),
  userFindUnique: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/db', () => ({
  prisma: {
    invoiceBrandingSettings: { findUnique: mocks.brandingFindUnique },
    proHolidayAnnualPurchase: { findUnique: mocks.holidayPurchaseFindUnique },
    proTrial: { findUnique: mocks.proTrialFindUnique },
    qaUserAccount: { findUnique: mocks.qaAccountFindUnique },
    user: { findUnique: mocks.userFindUnique },
  },
}));
vi.mock('@/lib/require-auth', () => ({ getSessionUser: mocks.getSessionUser }));
vi.mock('@/lib/business/pro-access', () => ({
  hasProEntitlement: mocks.hasProEntitlement,
}));
vi.mock('@/lib/pdf/client', () => ({
  renderDocumentPdf: mocks.renderDocumentPdf,
  UnsupportedPdfCharacterError: class UnsupportedPdfCharacterError extends Error {
    codePoint = 0;
  },
}));
vi.mock('@/lib/business/invoice-pdf-usage', () => ({
  completeInvoicePdfUsage: mocks.completeUsage,
  InvoicePdfUsageInProgressError: class InvoicePdfUsageInProgressError extends Error {},
  InvoicePdfUsageLimitError: class InvoicePdfUsageLimitError extends Error {},
  invoiceUsageIdentityForUser: (userId: string) => `user:${userId}`,
  releaseInvoicePdfUsage: mocks.releaseUsage,
  reserveInvoicePdfUsage: mocks.reserveUsage,
}));

import { POST } from '@/app/api/invoice-pdf/route';

const documentSpec = {
  title: 'INVOICE',
  // The current attribution line; the route leaves it unchanged for these accounts.
  footer: 'No account required. Made with PaidQuick · paidquickapp.com',
};

function request() {
  return POST(
    new Request('https://paidquick.test/api/invoice-pdf', {
      method: 'POST',
      body: JSON.stringify(documentSpec),
      headers: { 'content-type': 'application/json' },
    }),
  );
}

describe('authenticated invoice PDF Pro attribution', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getSessionUser.mockResolvedValue({ id: 'user-1', email: 'owner@example.test' });
    mocks.hasProEntitlement.mockResolvedValue(true);
    mocks.brandingFindUnique.mockResolvedValue(null);
    mocks.holidayPurchaseFindUnique.mockResolvedValue(null);
    mocks.proTrialFindUnique.mockResolvedValue(null);
    mocks.qaAccountFindUnique.mockResolvedValue({ kind: 'pro_business' });
    mocks.userFindUnique.mockResolvedValue({ email: 'owner@example.test', emailVerified: true });
    mocks.renderDocumentPdf.mockResolvedValue(new Uint8Array([1, 2, 3]));
    mocks.reserveUsage.mockResolvedValue({
      status: 'reserved',
      reservationId: 'reservation-1',
      periodKey: '2026-10',
    });
  });

  it('removes attribution when an active Pro account has no saved branding row', async () => {
    const response = await request();

    expect(response.status).toBe(200);
    expect(mocks.reserveUsage).not.toHaveBeenCalled();
    expect(mocks.completeUsage).not.toHaveBeenCalled();
    expect(mocks.renderDocumentPdf).toHaveBeenCalledWith({
      title: 'INVOICE',
      footer: 'No account required.',
    });
  });

  it('keeps attribution when an active Pro user explicitly leaves the setting off', async () => {
    mocks.brandingFindUnique.mockResolvedValue({ hidePaidQuickFooter: false });

    const response = await request();

    expect(response.status).toBe(200);
    expect(mocks.renderDocumentPdf).toHaveBeenCalledWith(documentSpec);
  });

  it('keeps attribution for a non-Pro user and does not read Pro branding', async () => {
    mocks.hasProEntitlement.mockResolvedValue(false);
    mocks.brandingFindUnique.mockResolvedValue({ hidePaidQuickFooter: true });

    const response = await request();

    expect(response.status).toBe(200);
    expect(mocks.brandingFindUnique).not.toHaveBeenCalled();
    expect(mocks.reserveUsage).toHaveBeenCalledWith({
      identityKey: 'user:user-1',
      userId: 'user-1',
    });
    expect(mocks.completeUsage).toHaveBeenCalledWith('reservation-1');
    expect(mocks.renderDocumentPdf).toHaveBeenCalledWith(documentSpec);
  });
});
