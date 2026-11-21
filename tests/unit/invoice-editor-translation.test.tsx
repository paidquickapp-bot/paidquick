// @polsia:user-owned — Release 2 (Nov 2026): translate typed descriptions, review, then use.
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/auth-client', () => ({
  useSession: () => ({ data: null, isPending: false }),
}));
const api = vi.hoisted(() => ({ calls: [] as { path: string; body?: unknown }[], remaining: 3 }));
vi.mock('@/lib/api-client', () => ({
  apiFetch: vi.fn(async (path: string, init?: { method?: string; body?: string }) => {
    api.calls.push({ path, body: init?.body ? JSON.parse(init.body) : undefined });
    if (path === '/api/translate-descriptions' && init?.method === 'POST') {
      api.remaining -= 1;
      return { translations: ['Living room and kitchen painting'], remaining: api.remaining };
    }
    if (path === '/api/translate-descriptions')
      return { available: true, remaining: api.remaining, limit: 3 };
    return new Promise(() => {});
  }),
}));
vi.mock('@/components/custom/invoice-send-dialog', () => ({ InvoiceSendDialog: () => null }));
const downloads = vi.hoisted(() => ({ attempts: 0, allowed: 0 }));
vi.mock('@/components/custom/pdf-download-button', () => ({
  PdfDownloadButton: ({
    beforeDownload,
    children,
  }: {
    beforeDownload?: () => boolean;
    children: React.ReactNode;
  }) => (
    <button
      type="button"
      data-testid="download"
      onClick={() => {
        downloads.attempts += 1;
        if (!beforeDownload || beforeDownload()) downloads.allowed += 1;
      }}
    >
      {children}
    </button>
  ),
}));
const tracked = vi.hoisted(() => ({ events: [] as { event: string; metadata?: unknown }[] }));
vi.mock('@/lib/business/product-events-client', () => ({
  trackProductEvent: (event: string, options?: { metadata?: unknown }) => {
    tracked.events.push({ event, metadata: options?.metadata });
    return Promise.resolve();
  },
}));

import { InvoiceEditor } from '@/components/custom/invoice-editor';
import { UiLanguageProvider } from '@/components/custom/ui-language';
import { buildTradeStarterLines } from '@/lib/business/trade-starter-kits';

let container: HTMLDivElement;
let root: ReturnType<typeof createRoot>;

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  window.localStorage.clear();
  window.sessionStorage.clear();
  downloads.attempts = 0;
  downloads.allowed = 0;
  tracked.events = [];
  Element.prototype.scrollIntoView = vi.fn();
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

async function render(language: 'en' | 'es') {
  await act(async () =>
    root.render(
      <UiLanguageProvider initialLanguage={language}>
        <InvoiceEditor />
      </UiLanguageProvider>,
    ),
  );
}

const flush = () => act(async () => new Promise((resolve) => setTimeout(resolve, 0)));

function buttonByText(text: string): HTMLButtonElement {
  const button = [...container.querySelectorAll('button')].find(
    (candidate) => candidate.textContent?.trim() === text,
  );
  if (!button) throw new Error(`No button "${text}"`);
  return button;
}

function descriptions(): string[] {
  return [...container.querySelectorAll<HTMLInputElement>('input[id$="-description"]')].map(
    (input) => input.value,
  );
}

async function typeInto(input: HTMLInputElement, value: string) {
  await act(async () => {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
    setter?.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

describe('description translation', () => {
  it('offers translation for typed Spanish lines, shows it for review, then uses it', async () => {
    api.calls = [];
    api.remaining = 3;
    await render('es');
    await flush();
    await act(async () => buttonByText('Pintura').click());
    await flush();
    const first = container.querySelector<HTMLInputElement>('input[id$="-description"]');
    await typeInto(first as HTMLInputElement, 'Pintura de sala y cocina');
    await flush();
    const englishButtons = [...container.querySelectorAll('button')].filter(
      (button) => button.textContent === 'English',
    );
    await act(async () => englishButtons[1]?.click());
    await flush();

    expect(container.textContent).toContain('Gratis: te quedan 3 de 3 hoy.');
    await act(async () => buttonByText('Traducir mis descripciones al inglés').click());
    await flush();
    const post = api.calls.find((call) => call.body);
    expect(post?.body).toEqual({ lines: ['Pintura de sala y cocina'], from: 'es', to: 'en' });
    expect(container.textContent).toContain('Revisa la traducción antes de descargar');
    expect(container.textContent).toContain('Original: Pintura de sala y cocina');
    // Nothing changes on the invoice until the contractor confirms.
    expect(descriptions()[0]).toBe('Pintura de sala y cocina');

    await act(async () => buttonByText('Usar estas descripciones').click());
    const english = buildTradeStarterLines('painting', 'en').map((line) => line.description);
    expect(descriptions()).toEqual(['Living room and kitchen painting', ...english.slice(1)]);
    expect(container.textContent).not.toContain('Tus descripciones se quedan como las escribiste.');
  });
});
