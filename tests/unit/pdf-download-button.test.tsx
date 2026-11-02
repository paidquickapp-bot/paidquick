// @polsia:user-owned — PDF download feedback coverage.
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PdfDownloadButton } from '@/components/custom/pdf-download-button';

vi.mock('@/components/ui/button', () => ({
  Button: ({ children, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) => (
    <button {...props}>{children}</button>
  ),
}));

vi.mock('@/lib/business/product-events-client', () => ({
  trackProductEvent: vi.fn(),
}));

vi.mock('lucide-react', () => ({
  Check: () => null,
  Download: () => null,
  Loader2: () => null,
}));

describe('PDF download feedback', () => {
  let container: HTMLDivElement;
  let root: ReturnType<typeof createRoot>;
  let createObjectUrl: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    container = document.createElement('div');
    document.body.append(container);
    root = createRoot(container);
    createObjectUrl = vi.fn(() => 'blob:invoice');
    vi.stubGlobal('URL', { ...URL, createObjectURL: createObjectUrl, revokeObjectURL: vi.fn() });
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('shows preparing feedback and then a successful download state', async () => {
    let resolveFetch: ((response: Response) => void) | undefined;
    vi.stubGlobal(
      'fetch',
      vi.fn(
        () =>
          new Promise<Response>((resolve) => {
            resolveFetch = resolve;
          }),
      ),
    );
    await act(async () => {
      root.render(
        <PdfDownloadButton documentSpec={{ title: 'Invoice' }} fileName="invoice.pdf">
          Download invoice PDF
        </PdfDownloadButton>,
      );
    });

    const button = container.querySelector('button');
    if (!button) throw new Error('Download button did not render');
    expect(button.textContent).toContain('Download invoice PDF');

    await act(async () => button.click());
    expect(button.textContent).toContain('Preparing PDF...');
    expect(button.disabled).toBe(true);

    await act(async () => {
      resolveFetch?.(
        new Response(new Blob(['pdf-bytes'], { type: 'application/pdf' }), {
          headers: { 'content-type': 'application/pdf' },
        }),
      );
      await Promise.resolve();
    });

    expect(button.textContent).toContain('Downloaded.');
    expect(button.disabled).toBe(false);
    expect(createObjectUrl).toHaveBeenCalledOnce();
  });

  it('does not report success for a non-PDF response', async () => {
    const onSuccess = vi.fn();
    const onError = vi.fn();
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(JSON.stringify({ error: 'pdf_generation_failed' }), {
            headers: { 'content-type': 'application/json' },
            status: 200,
          }),
      ),
    );
    await act(async () => {
      root.render(
        <PdfDownloadButton
          documentSpec={{ title: 'Invoice' }}
          onSuccess={onSuccess}
          onError={onError}
        />,
      );
    });

    const button = container.querySelector('button');
    if (!button) throw new Error('Download button did not render');
    await act(async () => button.click());

    expect(button.textContent).toContain('Download PDF');
    expect(onSuccess).not.toHaveBeenCalled();
    expect(onError).toHaveBeenCalledWith(expect.any(Error));
    expect(createObjectUrl).not.toHaveBeenCalled();
  });
});
