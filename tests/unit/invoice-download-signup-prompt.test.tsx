// @polsia:user-owned — the two offers shown right after a guest's free PDF download.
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

  async function render(downloaded: boolean, language: 'en' | 'es' = 'en') {
    await act(async () =>
      root.render(
        <UiLanguageProvider initialLanguage={language}>
          <InvoiceDownloadSignupPrompt downloaded={downloaded} />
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

  it('offers a free account and the Pro trial after a download', async () => {
    await render(true);
    expect(container.textContent).toContain('Your PDF is downloading.');
    expect(container.textContent).toContain('Save this client for next time');
    expect(container.textContent).toContain('Want them to pay you in one tap?');
    expect(container.textContent).toContain('Venmo, Cash App, PayPal or Zelle');
    expect(container.textContent).toContain('Try Pro free for 7 days');
    expect(container.textContent).toContain('$5/month, or $39/year paid once');
    expect(hrefs()).toEqual(['/signup?from=invoice', '/signup?plan=monthly&from=invoice']);
    expect(
      container
        .querySelector('a[href="/signup?plan=monthly&from=invoice"]')
        ?.getAttribute('data-paidquick-funnel'),
    ).toBe('free-trial-cta');
  });

  it('shows the offers in Spanish when the page language is Spanish', async () => {
    await render(true, 'es');
    expect(container.textContent).toContain('Guarda este cliente para la próxima vez');
    expect(container.textContent).toContain('¿Quieres que te paguen con un solo toque?');
    expect(container.textContent).toContain('Prueba Pro gratis por 7 días');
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
