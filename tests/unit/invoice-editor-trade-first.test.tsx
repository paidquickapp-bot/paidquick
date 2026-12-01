// @polsia:user-owned — Phase 1 (Nov 2026): trade buttons first, example prices, Spanish -> English.
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/auth-client', () => ({
  useSession: () => ({ data: null, isPending: false }),
}));
vi.mock('@/lib/api-client', () => ({ apiFetch: vi.fn(() => new Promise(() => {})) }));
vi.mock('@/components/custom/invoice-send-dialog', () => ({ InvoiceSendDialog: () => null }));
const downloads = vi.hoisted(() => ({ attempts: 0, allowed: 0, spec: null as unknown }));
vi.mock('@/components/custom/pdf-download-button', () => ({
  PdfDownloadButton: ({
    beforeDownload,
    children,
    documentSpec,
  }: {
    beforeDownload?: () => boolean;
    children: React.ReactNode;
    documentSpec?: unknown;
  }) => (
    <button
      type="button"
      data-testid="download"
      onClick={() => {
        downloads.attempts += 1;
        if (!beforeDownload || beforeDownload()) {
          downloads.allowed += 1;
          downloads.spec = documentSpec;
        }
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
  downloads.spec = null;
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
  it('opens with client, job and price; trade buttons, document type and business name follow', async () => {
    await render('en');
    const html = container.innerHTML;
    const client = html.indexOf('id="clientName"');
    const items = html.indexOf('-description"');
    const trade = html.indexOf('Start from a trade');
    const details = html.indexOf('id="invoice-details-heading"');
    const business = html.indexOf('id="businessName"');
    const download = html.indexOf('Download PDF');
    expect(client).toBeGreaterThan(-1);
    expect(client).toBeLessThan(items);
    expect(items).toBeLessThan(trade);
    expect(trade).toBeLessThan(details);
    expect(details).toBeLessThan(business);
    expect(business).toBeLessThan(download);
    expect(buttonByText('Lawn care')).toBeTruthy();
    expect(container.querySelector('#trade-starter')?.textContent).toContain('More trades');
  });

  it('marks trade prices as examples and downloads with them as shown (E12)', async () => {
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
    expect(container.textContent).toContain('Using the example price. Tap any price to change it.');
    await act(async () =>
      (container.querySelector('[data-testid="download"]') as HTMLElement).click(),
    );
    // E12: no block; the example prices go on the PDF as shown.
    expect(downloads.allowed).toBe(1);
    expect(container.textContent).not.toContain('Check the example prices before you download');
    expect(tracked.events.some((entry) => entry.event === 'download_blocked')).toBe(false);
    expect(
      tracked.events.find((entry) => entry.event === 'download_with_defaults')?.metadata,
    ).toMatchObject({ reason: 'example_price' });

    // "Keep this price" still works and removes the example label.
    for (const keep of [...container.querySelectorAll('button')].filter(
      (button) => button.textContent === 'Keep this price',
    )) {
      await act(async () => keep.click());
    }
    expect(container.textContent).not.toContain('Example price. Confirm or change it.');
    expect(container.textContent).not.toContain('Using the example price.');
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

  it('offers a labeled sample PDF on an empty form and an unchecked email opt-in', async () => {
    await render('en');
    const sample = [...container.querySelectorAll('a')].find(
      (link) => link.textContent === 'See a sample PDF',
    );
    expect(sample?.getAttribute('href')).toBe('/api/sample-invoice-pdf?lang=en');
    expect(container.textContent).toContain('Example invoice with made-up data, not yours.');
    await act(async () =>
      sample?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })),
    );
    expect(tracked.events.some((entry) => entry.event === 'sample_pdf_opened')).toBe(true);

    const optIn = [...container.querySelectorAll('label')].find((label) =>
      label.textContent?.includes('Email me a copy of this invoice and a few short tips'),
    );
    const box = optIn?.querySelector<HTMLInputElement>('input[type="checkbox"]');
    expect(box?.checked).toBe(false);
    expect(container.querySelector('input[type="email"]')).toBeNull();
    await act(async () => box?.click());
    expect(container.querySelector('input[type="email"]')).toBeTruthy();
  });

  it('shows the Spanish sample link and opt-in text on a Spanish page', async () => {
    await render('es');
    expect(container.textContent).toContain('Ver un PDF de muestra');
    expect(container.textContent).toContain(
      'Envíame una copia de esta factura y unos consejos cortos para cobrar (opcional).',
    );
  });

  it('downloads without a client name, printing "Client" (E12), and shows a tip', async () => {
    await render('en');
    const business = container.querySelector<HTMLInputElement>('#businessName');
    if (!business) throw new Error('no business field');
    await typeInto(business, 'Rivera Painting Co.');
    const description = container.querySelector<HTMLInputElement>('input[id$="-description"]');
    const price = container.querySelector<HTMLInputElement>('input[id$="-rate"]');
    if (!description || !price) throw new Error('no line fields');
    await typeInto(description, 'Interior repaint');
    await typeInto(price, '1850');
    await flush();
    expect(container.textContent).toContain(
      "Tip: add your client's name so the invoice looks finished.",
    );
    await act(async () =>
      container.querySelector<HTMLButtonElement>('[data-testid="download"]')?.click(),
    );
    await flush();
    expect(downloads.allowed).toBe(1);
    expect(container.querySelectorAll('[role="alert"]').length).toBe(0);
    expect(JSON.stringify(downloads.spec)).toContain('"name":"Client"');
    expect(
      tracked.events.find((entry) => entry.event === 'download_with_defaults')?.metadata,
    ).toMatchObject({ reason: 'client' });
    expect(business.value).toBe('Rivera Painting Co.');
    expect(description.value).toBe('Interior repaint');
  });

  it('prints "Cliente" on a Spanish invoice with no client name', async () => {
    await render('es');
    const description = container.querySelector<HTMLInputElement>('input[id$="-description"]');
    const price = container.querySelector<HTMLInputElement>('input[id$="-rate"]');
    if (!description || !price) throw new Error('no line fields');
    await typeInto(description, 'Limpieza profunda');
    await typeInto(price, '340');
    await act(async () =>
      container.querySelector<HTMLButtonElement>('[data-testid="download"]')?.click(),
    );
    await flush();
    expect(downloads.allowed).toBe(1);
    expect(JSON.stringify(downloads.spec)).toContain('"name":"Cliente"');
  });

  it('still names a missing price at Download and keeps what was typed', async () => {
    await render('en');
    const description = container.querySelector<HTMLInputElement>('input[id$="-description"]');
    const price = container.querySelector<HTMLInputElement>('input[id$="-rate"]');
    if (!description || !price) throw new Error('no line fields');
    await typeInto(description, 'Interior repaint');
    await typeInto(price, '');
    await act(async () =>
      container.querySelector<HTMLButtonElement>('[data-testid="download"]')?.click(),
    );
    await flush();
    expect(downloads.allowed).toBe(0);
    const blocked = tracked.events.find((entry) => entry.event === 'download_blocked');
    expect(blocked?.metadata).toMatchObject({ reason: 'price' });
    expect(description.value).toBe('Interior repaint');
  });
});
