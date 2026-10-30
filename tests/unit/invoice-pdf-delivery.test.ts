// @polsia:user-owned — fail-open invoice email PDF preflight coverage.
// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ renderDocumentPdf: vi.fn() }));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/pdf/client', () => ({ renderDocumentPdf: mocks.renderDocumentPdf }));

import { preflightInvoicePdf } from '@/lib/business/invoice-pdf-delivery';

describe('invoice email PDF preflight', () => {
  beforeEach(() => {
    mocks.renderDocumentPdf.mockReset();
  });

  it('logs a PDF-generation error and resolves when delivery rendering fails', async () => {
    const error = new Error('renderer unavailable');
    mocks.renderDocumentPdf.mockRejectedValue(error);
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    await expect(
      preflightInvoicePdf({ invoiceNumber: 'INV-002', documentSpec: { title: 'INVOICE' } }),
    ).resolves.toBeUndefined();

    expect(errorSpy).toHaveBeenCalledWith(
      'PaidQuick invoice PDF generation failed for INV-002; sending email without attachment.',
      error,
    );
    errorSpy.mockRestore();
  });

  it('does not log when the invoice PDF renders successfully', async () => {
    mocks.renderDocumentPdf.mockResolvedValue(new Uint8Array([1, 2, 3]));
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    await preflightInvoicePdf({ invoiceNumber: 'INV-002', documentSpec: { title: 'INVOICE' } });

    expect(errorSpy).not.toHaveBeenCalled();
    errorSpy.mockRestore();
  });
});
