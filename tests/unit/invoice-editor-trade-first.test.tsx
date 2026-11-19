// @polsia:user-owned — Phase 1 (Nov 2026): trade buttons first, example prices, Spanish -> English.
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/auth-client', () => ({
  useSession: () => ({ data: null, isPending: false }),
}));
vi.mock('@/lib/api-client', () => ({ apiFetch: vi.fn(() => new Promise(() => {})) }));
vi.mock('@/components/custom/invoice-send-dialog', () => ({ InvoiceSendDialog: () => null }));
const downloads = vi.hoisted(() => ({ attempts: 0, allowed: 0 }));
vi.mock('@/components/custom/guest-invoice-pdf-gate', () => ({
  GuestInvoicePdfGate: ({ onValidate }: { onValidate: () => boolean }) => (
    <button
      type="button"
      data-testid="download"
      onClick={() => {
        downloads.attempts += 1;
        if (onValidate()) downloads.allowed += 1;
      }}
    >
      Download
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

describe('invoice editor phase 1', () => {
  it('puts the trade buttons before the client name and the business name after the items', async () => {
    await render('en');
    const html = container.innerHTML;
    const trade = html.indexOf('Start from a trade');
    const client = html.indexOf('id="clientName"');
    const items = html.indexOf('-description"');
    const business = html.indexOf('id="businessName"');
    expect(trade).toBeGreaterThan(-1);
    expect(trade).toBeLessThan(client);
    expect(client).toBeLessThan(items);
    expect(items).toBeLessThan(business);
    expect(buttonByText('Lawn care')).toBeTruthy();
    expect(container.querySelector('#trade-starter')?.textContent).toContain('More trades');
  });

  it('marks trade prices as examples and asks to confirm them before download', async () => {
    await render('en');
    await act(async () => buttonByText('Painting').click());
    await flush();
    expect(descriptions()).toEqual(
      buildTradeStarterLines('painting', 'en').map((line) => line.description),
    );
    expect(container.textContent).toContain('Trade: Painting');
    expect(container.textContent).toContain('Example price. Confirm or change it.');

    await typeInto(
      container.querySelector<HTMLInputElement>('#clientName') as HTMLInputElement,
      'Ana',
    );
    await flush();
    await act(async () =>
      (container.querySelector('[data-testid="download"]') as HTMLElement).click(),
    );
    expect(downloads.allowed).toBe(0);
    expect(container.textContent).toContain('Check the example prices before you download');
    expect(
      tracked.events.find((entry) => entry.event === 'download_blocked')?.metadata,
    ).toMatchObject({
      reason: 'example_price',
    });

    for (const keep of [...container.querySelectorAll('button')].filter(
      (button) => button.textContent === 'Keep this price',
    )) {
      await act(async () => keep.click());
    }
    expect(container.textContent).not.toContain('Example price. Confirm or change it.');
    await act(async () =>
      (container.querySelector('[data-testid="download"]') as HTMLElement).click(),
    );
    expect(downloads.allowed).toBe(1);
  });

  it('shows the invoice language switch first in Spanish and switches untouched trade lines', async () => {
    await render('es');
    expect(container.textContent).toContain('Factura para tu cliente en');
    await act(async () => buttonByText('Pintura').click());
    await flush();
    const spanish = buildTradeStarterLines('painting', 'es').map((line) => line.description);
    expect(descriptions()).toEqual(spanish);

    // The user rewrites the first line in their own words.
    const first = container.querySelector<HTMLInputElement>('input[id$="-description"]');
    await typeInto(first as HTMLInputElement, 'Pintura de sala y cocina');
    await flush();

    const englishButton = [...container.querySelectorAll('button')].filter(
      (button) => button.textContent === 'English',
    );
    // The first "English" is the site switch; the top invoice switch comes next.
    await act(async () => englishButton[1]?.click());
    await flush();
    const english = buildTradeStarterLines('painting', 'en').map((line) => line.description);
    expect(descriptions()).toEqual(['Pintura de sala y cocina', ...english.slice(1)]);
    expect(container.textContent).toContain('Tus descripciones se quedan como las escribiste.');
  });
});
