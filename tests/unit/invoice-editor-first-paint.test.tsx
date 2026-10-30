// @polsia:user-owned — invoice editor first-render coverage.
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/auth-client', () => ({
  useSession: () => ({ data: null, isPending: true }),
}));
vi.mock('@/lib/api-client', () => ({ apiFetch: vi.fn() }));
vi.mock('@/components/custom/guest-invoice-pdf-gate', () => ({
  GuestInvoicePdfGate: () => null,
}));
vi.mock('@/components/custom/invoice-send-dialog', () => ({
  InvoiceSendDialog: () => null,
}));
vi.mock('@/components/custom/pdf-download-button', () => ({
  PdfDownloadButton: () => null,
}));

import { InvoiceEditor } from '@/components/custom/invoice-editor';

describe('invoice editor first paint', () => {
  it('renders the draft and live preview while the session and entitlement are pending', () => {
    const markup = renderToStaticMarkup(<InvoiceEditor />);

    expect(markup).toContain('Invoice details');
    expect(markup).toContain('Live preview');
    expect(markup).toContain('Your business');
    expect(markup).toContain('Your client');
    expect(markup).toContain('Checking PDF access');
  });
});
