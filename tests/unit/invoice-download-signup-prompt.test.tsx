// @polsia:user-owned — the one next step shown right after a guest's free PDF download.
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  InvoiceDownloadSignupPrompt,
  isSignupPromptDismissed,
} from '@/components/custom/invoice-download-signup-prompt';
import { UiLanguageProvider } from '@/components/custom/ui-language';

const session = vi.hoisted(() => ({
  value: { data: null as { user: { id: string } } | null, isPending: false },
}));

vi.mock('@/lib/auth-client', () => ({ useSession: () => session.value }));
vi.mock('@/components/ui/button', () => ({
  Button: ({ children }: { children: React.ReactNode }) => children,
}));

describe('InvoiceDownloadSignupPrompt', () => {
  let container: HTMLDivElement;
  let root: ReturnType<typeof createRoot>;

  beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    window.localStorage.clear();
    session.value = { data: null, isPending: false };
    container = document.createElement('div');
    document.body.append(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
    vi.unstubAllGlobals();
  });

  async function render(
    downloaded: boolean,
    language: 'en' | 'es' = 'en',
    invoice: { invoiceNumber?: string; clientName?: string } = {},
  ) {
    await act(async () =>
      root.render(
        <UiLanguageProvider initialLanguage={language}>
          <InvoiceDownloadSignupPrompt downloaded={downloaded} {...invoice} />
        </UiLanguageProvider>,
      ),
    );
  }

  function hrefs(): (string | null)[] {
    return [...container.querySelectorAll('a')].map((link) => link.getAttribute('href'));
  }

  it('stays hidden until the PDF has downloaded', async () => {
    await render(false);
    expect(container.textContent).toBe('');
  });

  it('offers one next step tied to the invoice: send it as a pay link (trial, back to /invoice)', async () => {
    await render(true, 'en', { invoiceNumber: 'INV-1050', clientName: 'Maria Lopez' });
    const text = container.textContent ?? '';
    expect(text).toContain('Your PDF is downloading.');
    expect(text).toContain('Next: send invoice INV-1050 as a pay link');
    expect(text).toContain('automatic reminder if it isn');
    expect(text).toContain('Maria Lopez taps Venmo, Cash App, PayPal or Zelle');
    expect(text).toContain('Send it as a pay link');
    expect(text).toContain('Free for 7 days, no card. Then $5/month or $39/year.');
    expect(text).not.toContain('Create free account');
    expect(hrefs()).toEqual(['/signup?plan=monthly&from=invoice&next=%2Finvoice']);
    expect(container.querySelector('a')?.getAttribute('data-paidquick-funnel')).toBe(
      'free-trial-cta',
    );
  });

  it('falls back to generic wording without an invoice number or client', async () => {
    await render(true);
    expect(container.textContent).toContain('Next: send this invoice as a pay link');
    expect(container.textContent).toContain('Your client taps');
  });

  it('shows the next step in Spanish when the page language is Spanish', async () => {
    await render(true, 'es', { invoiceNumber: 'INV-7', clientName: '' });
    expect(container.textContent).toContain(
      'Siguiente: envía la factura INV-7 como enlace de pago',
    );
    expect(container.textContent).toContain('recordatorio automático');
    expect(container.textContent).toContain('Gratis por 7 días, sin tarjeta.');
  });

  it('is not shown to signed-in accounts and can be dismissed', async () => {
    session.value = { data: { user: { id: 'user-1' } }, isPending: false };
    await render(true);
    expect(container.textContent).toBe('');

    session.value = { data: null, isPending: false };
    await render(true);
    const dismiss = container.querySelector<HTMLButtonElement>('button[aria-label]');
    await act(async () => dismiss?.click());
    expect(container.textContent).toBe('');
    expect(
      isSignupPromptDismissed(
        window.localStorage.getItem('paidquick:invoice-download-signup-dismissed-at'),
      ),
    ).toBe(true);
  });
});
