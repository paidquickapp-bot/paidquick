// @polsia:user-owned — invoice editor first-render coverage.
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

const sessionState = vi.hoisted(() => ({ isPending: true }));

vi.mock('@/lib/auth-client', () => ({
  useSession: () => ({ data: null, isPending: sessionState.isPending }),
}));
vi.mock('@/lib/api-client', () => ({ apiFetch: vi.fn() }));
vi.mock('@/components/custom/guest-invoice-pdf-gate', () => ({
  GuestInvoicePdfGate: () => null,
}));
vi.mock('@/components/custom/invoice-send-dialog', () => ({
  InvoiceSendDialog: () => null,
}));
vi.mock('@/components/custom/pdf-download-button', () => ({
  PdfDownloadButton: ({ endpoint, children }: { endpoint: string; children: React.ReactNode }) => (
    <button type="button" data-endpoint={endpoint}>
      {children}
    </button>
  ),
}));

import { InvoiceEditor } from '@/components/custom/invoice-editor';

describe('invoice editor first paint', () => {
  it('renders the draft and live preview while the session and entitlement are pending', () => {
    sessionState.isPending = true;
    const markup = renderToStaticMarkup(<InvoiceEditor />);

    expect(markup).toContain('Invoice details');
    expect(markup).toContain('Live preview');
    expect(markup).toContain('Your business');
    // E12: an empty client name previews as it prints on the invoice PDF.
    expect(markup).toContain('>Client</p>');
    expect(markup).toContain('Checking PDF access');
  });

  it('gives guests an instant download, a language toggle and locked Pro templates', () => {
    sessionState.isPending = false;
    const markup = renderToStaticMarkup(<InvoiceEditor />);

    expect(markup).toContain('data-endpoint="/api/guest-invoice/download"');
    expect(markup).toContain('Download PDF');
    expect(markup).toContain('Invoice language');
    expect(markup).toContain('Español');
    expect(markup).toContain('More options');
    expect(markup).toContain('Available with PaidQuick Pro');
    expect(markup).not.toContain('id="invoice-logo"');
    expect(markup).not.toContain('3 free');
    expect(markup.indexOf('Download PDF')).toBeGreaterThan(markup.indexOf('Payment info'));
  });
});
