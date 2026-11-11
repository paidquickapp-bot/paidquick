// The /invoice heading says "free" only to visitors without Pro; Pro members see a Pro heading.
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  session: null as null | { user: { id: string } },
  apiFetch: vi.fn(),
}));

vi.mock('@/lib/auth-client', () => ({
  useSession: () => ({ data: mocks.session, isPending: false }),
}));
vi.mock('@/lib/api-client', () => ({ apiFetch: mocks.apiFetch }));

import { InvoicePageIntro } from '@/components/custom/invoice-page-copy';
import { UiLanguageProvider } from '@/components/custom/ui-language';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

async function renderIntro(language: 'en' | 'es' = 'en') {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  await act(async () => {
    root.render(
      <UiLanguageProvider initialLanguage={language}>
        <InvoicePageIntro />
      </UiLanguageProvider>,
    );
  });
  await act(async () => {
    await Promise.resolve();
  });
  const heading = container.querySelector('h1')?.textContent ?? '';
  act(() => root.unmount());
  container.remove();
  return heading;
}

describe('invoice page heading', () => {
  afterEach(() => {
    mocks.session = null;
    mocks.apiFetch.mockReset();
  });

  it('keeps the free heading for guests without checking Pro', async () => {
    expect(await renderIntro()).toBe('Free invoice maker. No signup.');
    expect(mocks.apiFetch).not.toHaveBeenCalled();
  });

  it('keeps the free heading for signed-in free accounts', async () => {
    mocks.session = { user: { id: 'u1' } };
    mocks.apiFetch.mockResolvedValue({ activePro: false });
    expect(await renderIntro()).toBe('Free invoice maker. No signup.');
  });

  it('shows the Pro heading to Pro members, in both languages', async () => {
    mocks.session = { user: { id: 'u1' } };
    mocks.apiFetch.mockResolvedValue({ activePro: true });
    expect(await renderIntro('en')).toBe('Invoice maker - Pro');
    expect(await renderIntro('es')).toBe('Creador de facturas - Pro');
  });
});
