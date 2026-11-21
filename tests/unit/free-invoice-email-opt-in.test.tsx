// @polsia:user-owned — optional opt-in at the free download: consent first, then the verified copy.
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({ calls: [] as { path: string; body: Record<string, unknown> }[] }));
vi.mock('@/lib/api-client', () => ({
  apiFetch: vi.fn(async (path: string, init: { body: string }) => {
    api.calls.push({ path, body: JSON.parse(init.body) });
    if (path === '/api/free-invoice/opt-in') return { status: 'saved' };
    return {
      status: 'awaiting_verification',
      token: 't'.repeat(40),
      emailMasked: 'm***@example.com',
      expiresAt: new Date().toISOString(),
    };
  }),
}));
vi.mock('@/lib/business/product-events-client', () => ({
  getProductVisitorId: () => 'visitor_12345678',
  trackProductEvent: () => Promise.resolve(),
}));

import { FreeInvoiceEmailOptIn } from '@/components/custom/free-invoice-email-opt-in';
import { UiLanguageProvider } from '@/components/custom/ui-language';
import { buildSampleInvoiceDocument } from '@/lib/business/sample-invoice';

let container: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
const { documentSpec } = buildSampleInvoiceDocument('en');

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  api.calls = [];
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

async function render(downloadCount: number, language: 'en' | 'es' = 'en') {
  await act(async () =>
    root.render(
      <UiLanguageProvider initialLanguage={language}>
        <FreeInvoiceEmailOptIn
          documentSpec={documentSpec}
          fileName="invoice.pdf"
          downloadCount={downloadCount}
        />
      </UiLanguageProvider>,
    ),
  );
}

async function tickAndType(email: string) {
  await act(async () =>
    container.querySelector<HTMLInputElement>('input[type="checkbox"]')?.click(),
  );
  const input = container.querySelector<HTMLInputElement>('input[type="email"]');
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, email);
    input?.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

describe('free invoice email opt-in', () => {
  it('is unchecked, and sends nothing before the invoice has downloaded', async () => {
    await render(0);
    expect(container.querySelector<HTMLInputElement>('input[type="checkbox"]')?.checked).toBe(
      false,
    );
    await tickAndType('maria@example.com');
    expect(container.textContent).not.toContain('Send my copy');
    expect(api.calls).toEqual([]);
  });

  it('after the download: stores consent, then asks for the verified copy with tips consent', async () => {
    await render(0);
    await tickAndType('maria@example.com');
    await render(1);
    await act(async () => new Promise((resolve) => setTimeout(resolve, 0)));
    expect(api.calls.map((call) => call.path)).toEqual([
      '/api/free-invoice/opt-in',
      '/api/guest-invoice/challenge',
    ]);
    expect(api.calls[0]?.body).toMatchObject({
      email: 'maria@example.com',
      consent: true,
      language: 'en',
      sourcePage: '/',
    });
    expect(api.calls[1]?.body).toMatchObject({ email: 'maria@example.com', marketingOptIn: true });
    expect(container.textContent).toContain('Check m***@example.com and tap the link');
    // A second download with the same email does not send again.
    await render(2);
    await act(async () => new Promise((resolve) => setTimeout(resolve, 0)));
    expect(api.calls).toHaveLength(2);
  });

  it('shows the Spanish text and check-your-email message', async () => {
    await render(1, 'es');
    expect(container.textContent).toContain(
      'Envíame una copia de esta factura y unos consejos cortos para cobrar (opcional).',
    );
    await tickAndType('maria@example.com');
    await act(async () =>
      container
        .querySelector<HTMLFormElement>('form')
        ?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })),
    );
    await act(async () => new Promise((resolve) => setTimeout(resolve, 0)));
    expect(container.textContent).toContain('Revisa m***@example.com y toca el enlace');
  });
});
