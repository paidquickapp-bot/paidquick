// @polsia:user-owned — the one next step shown right after a guest's free PDF download.
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  InvoiceDownloadSignupPrompt,
  isSignupPromptDismissed,
  wasSignupPromptShownThisSession,
} from '@/components/custom/invoice-download-signup-prompt';
import { UiLanguageProvider } from '@/components/custom/ui-language';

const session = vi.hoisted(() => ({
  value: { data: null as { user: { id: string } } | null, isPending: false },
}));

vi.mock('@/lib/auth-client', () => ({ useSession: () => session.value }));
vi.mock('@/components/ui/button', () => ({
  Button: ({ children }: { children: React.ReactNode }) => children,
}));
const tracked = vi.hoisted(() => ({ events: [] as string[] }));
vi.mock('@/lib/business/product-events-client', () => ({
  trackProductEvent: (event: string) => {
    tracked.events.push(event);
    return Promise.resolve();
  },
}));

describe('InvoiceDownloadSignupPrompt', () => {
  let container: HTMLDivElement;
  let root: ReturnType<typeof createRoot>;

  beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    window.localStorage.clear();
    window.sessionStorage.clear();
    tracked.events = [];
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
    invoice: {
      invoiceNumber?: string;
      clientName?: string;
      amount?: string;
      businessContact?: string;
    } = {},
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

  it('offers one next step: save this client with a free account (no-card trial, back to /invoice)', async () => {
    await render(true, 'en', {
      invoiceNumber: 'INV-1050',
      clientName: 'Maria Lopez',
      amount: '$2,450.00',
    });
    const text = container.textContent ?? '';
    expect(text).toContain('Invoice downloaded · #INV-1050 · $2,450.00');
    expect(text).toContain('Save this client and see who still owes you');
    expect(text).toContain('Maria Lopez');
    expect(text).toContain('Not paid yet');
    expect(text).toContain("Maria Lopez's info is ready next time, no retyping");
    expect(text).toContain("Save client — it's free");
    expect(text).toContain('7 days of Pro free, no card');
    expect(text).toContain('Your invoice stays filled in.');
    expect(text).toContain('No thanks, make another invoice');
    expect(text).not.toContain('free reminder');
    expect(text).toContain('Payment reminders sent for you (Pro, free for 7 days)');
    expect(hrefs()).toEqual(['/signup?plan=monthly&from=invoice-save-client&next=%2Finvoice']);
    expect(container.querySelector('a')?.getAttribute('data-paidquick-funnel')).toBe(
      'free-trial-cta',
    );
    expect(container.querySelector('label')?.textContent).toBe('Your email');
    expect(tracked.events).toEqual(['signup_prompt_shown']);
  });

  it('works without a client name or total', async () => {
    await render(true);
    const text = container.textContent ?? '';
    expect(text).toContain('Invoice downloaded');
    expect(text).toContain('Your client');
    expect(text).toContain("Your client's info is ready next time, no retyping");
  });

  it('prefills the email from the invoice and carries the typed email to /signup', async () => {
    await render(true, 'en', { businessContact: 'Pat@Example.com' });
    const input = container.querySelector<HTMLInputElement>('input[type="email"]');
    expect(input?.value).toBe('pat@example.com');
    await act(async () => container.querySelector('a')?.click());
    expect(JSON.parse(window.sessionStorage.getItem('paidquick:signup-prefill') ?? '{}')).toEqual({
      email: 'pat@example.com',
    });
  });

  it('shows the prompt in Spanish when the page language is Spanish', async () => {
    await render(true, 'es');
    expect(container.textContent).toContain('Guarda este cliente y ve quién todavía te debe');
    expect(container.textContent).toContain('Guardar cliente — es gratis');
    expect(container.textContent).toContain('Sin pagar');
    expect(container.textContent).toContain('No, gracias, hacer otra factura');
    expect(container.textContent).toContain(
      'Te enviamos los recordatorios de pago (Pro, gratis 7 días)',
    );
  });

  it('records a click on the button', async () => {
    await render(true);
    await act(async () => container.querySelector('a')?.click());
    expect(tracked.events).toContain('signup_prompt_clicked');
  });

  it('"No thanks" dismisses it and records the dismissal', async () => {
    await render(true);
    const noThanks = [...container.querySelectorAll('button')].find(
      (button) => button.textContent === 'No thanks, make another invoice',
    );
    await act(async () => noThanks?.click());
    expect(container.textContent).toBe('');
    expect(tracked.events).toEqual(['signup_prompt_shown', 'signup_prompt_dismissed']);
  });

  it('shows at most once per browser session', async () => {
    window.sessionStorage.setItem('paidquick:invoice-download-signup-shown', '1');
    await render(true);
    expect(container.textContent).toBe('');
    expect(wasSignupPromptShownThisSession({ getItem: () => '1' })).toBe(true);
    expect(wasSignupPromptShownThisSession(null)).toBe(false);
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
