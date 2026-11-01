// @polsia:user-owned — rendered feedback coverage for anonymous invoice PDF resend.
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GuestInvoicePdfGate } from '@/components/custom/guest-invoice-pdf-gate';

const { apiFetch } = vi.hoisted(() => ({ apiFetch: vi.fn() }));

vi.mock('@/lib/api-client', () => ({ apiFetch }));
vi.mock('@/lib/business/product-events-client', () => ({
  getProductVisitorId: () => undefined,
  trackProductEvent: vi.fn().mockResolvedValue(undefined),
}));
vi.mock('@/lib/business/tiktok-pixel', () => ({ trackTikTokEvent: vi.fn() }));
vi.mock('@/components/custom/guest-invoice-pdf-gate.module.css', () => ({ default: {} }));
vi.mock('@/components/ui/button', () => ({
  Button: ({
    asChild,
    children,
    ...props
  }: React.ButtonHTMLAttributes<HTMLButtonElement> & { asChild?: boolean }) =>
    asChild ? children : <button {...props}>{children}</button>,
}));
vi.mock('@/components/ui/input', () => ({
  Input: (props: React.InputHTMLAttributes<HTMLInputElement>) => <input {...props} />,
}));
vi.mock('@/components/ui/dialog', () => ({
  Dialog: ({ open, children }: { open: boolean; children: React.ReactNode }) =>
    open ? <div>{children}</div> : null,
  DialogContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DialogDescription: ({ children }: { children: React.ReactNode }) => <p>{children}</p>,
  DialogHeader: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DialogTitle: ({ children }: { children: React.ReactNode }) => <h2>{children}</h2>,
}));

vi.mock('lucide-react', () => ({
  ArrowRight: () => null,
  Mail: () => null,
  RefreshCw: () => null,
  Send: () => null,
  UserPlus: () => null,
  X: () => null,
  Zap: () => null,
}));

const documentSpec = { title: 'Invoice', lineItems: [] };
const challengeResponse = {
  status: 'awaiting_verification' as const,
  token: 'request-token-123456789012345678',
  emailMasked: 'pe••••@example.com',
  expiresAt: '2026-10-18T12:10:00.000Z',
};

describe('guest invoice PDF confirmation request feedback', () => {
  let container: HTMLDivElement;
  let root: ReturnType<typeof createRoot>;

  beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    apiFetch.mockReset();
    container = document.createElement('div');
    document.body.append(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
    vi.unstubAllGlobals();
  });

  async function renderGate() {
    await act(async () =>
      root.render(
        <GuestInvoicePdfGate
          documentSpec={documentSpec}
          fileName="paidquick-invoice.pdf"
          onRecipientEmail={() => undefined}
          onValidate={() => true}
        />,
      ),
    );
    await act(async () => container.querySelector('button')?.click());
    const input = container.querySelector<HTMLInputElement>('#guest-invoice-email');
    if (!input) throw new Error('Email field did not render');
    await act(async () => {
      const setInputValue = Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        'value',
      )?.set;
      setInputValue?.call(input, 'person@example.com');
      input.dispatchEvent(new InputEvent('input', { bubbles: true, data: 'person@example.com' }));
    });
    await act(async () =>
      container
        .querySelector('form')
        ?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })),
    );
    await act(async () => Promise.resolve());
  }

  it('renders an explicit success state with the active expiry after resend', async () => {
    apiFetch.mockResolvedValue(challengeResponse);
    await renderGate();
    await act(async () => Promise.resolve());

    expect(
      apiFetch.mock.calls.filter(([path]) => path === '/api/guest-invoice/challenge'),
    ).toHaveLength(1);
    expect(container.textContent).toContain('Check your email to finish');
    expect(container.textContent).toContain('Check pe••••@example.com for your confirmation link.');
    expect(container.textContent).toContain('Confirmation link sent. It expires in 24 hours.');
    expect(container.textContent).toContain('Active link expires at');
    expect(container.textContent).toContain(
      new Date(challengeResponse.expiresAt).toLocaleString([], {
        dateStyle: 'medium',
        timeStyle: 'short',
      }),
    );

    apiFetch.mockResolvedValue({ ...challengeResponse, expiresAt: '2026-10-18T12:20:00.000Z' });
    const resend = [...container.querySelectorAll('button')].find((button) =>
      button.textContent?.includes('Resend confirmation link'),
    );
    if (!resend) throw new Error('Resend button did not render');
    await act(async () => resend.click());

    expect(container.textContent).toContain('A new confirmation link was sent.');
    expect(container.textContent).toContain('It expires in 24 hours');
    expect(container.textContent).toContain(
      new Date('2026-10-18T12:20:00.000Z').toLocaleString([], {
        dateStyle: 'medium',
        timeStyle: 'short',
      }),
    );
  });

  it('offers a free account and the Pro trial while the guest waits for the email', async () => {
    apiFetch.mockResolvedValue(challengeResponse);
    await renderGate();
    await act(async () => Promise.resolve());

    const hrefs = [...container.querySelectorAll('a')].map((link) => link.getAttribute('href'));
    expect(hrefs).toContain('/signup?from=invoice');
    expect(hrefs).toContain('/signup?plan=monthly&from=invoice');
    expect(container.textContent).toContain('Save this client for next time');
    expect(container.textContent).toContain('Want them to pay you in one tap?');
    expect(container.textContent).toContain('Try Pro free for 7 days');
  });

  it('renders a send error and leaves the resend control available for retry', async () => {
    apiFetch.mockResolvedValue(challengeResponse);
    await renderGate();
    await act(async () => Promise.resolve());

    apiFetch.mockRejectedValueOnce(
      new Error('request failed', {
        cause: {
          error: 'We could not send a new confirmation link. No changes were made. Try again.',
        },
      }),
    );
    const resend = [...container.querySelectorAll('button')].find((button) =>
      button.textContent?.includes('Resend confirmation link'),
    );
    if (!resend) throw new Error('Resend button did not render');
    await act(async () => resend.click());

    expect(container.querySelector('[role="alert"]')?.textContent).toContain(
      'We could not send a new confirmation link. No changes were made. Try again.',
    );
    expect(resend.disabled).toBe(false);
  });

  it('keeps the open dialog actionable when the initial send fails', async () => {
    apiFetch.mockRejectedValueOnce(
      new Error('request failed', {
        cause: { error: 'We could not send the confirmation email. Try again.' },
      }),
    );
    await renderGate();

    expect(container.querySelector('[role="alert"]')?.textContent).toContain(
      'We could not send the confirmation email. Try again.',
    );
    expect(
      [...container.querySelectorAll('button')].some((button) =>
        button.textContent?.includes('Send confirmation link'),
      ),
    ).toBe(true);

    apiFetch.mockResolvedValueOnce(challengeResponse);
    const form = container.querySelector('form');
    if (!form) throw new Error('Email request form did not render for retry');
    await act(async () =>
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })),
    );

    expect(
      apiFetch.mock.calls.filter(([path]) => path === '/api/guest-invoice/challenge'),
    ).toHaveLength(2);
    expect(container.textContent).toContain('Check your email to finish');
    expect(container.textContent).toContain('Check pe••••@example.com for your confirmation link.');
  });

  it('posts once when the guest clicks Send confirmation link once', async () => {
    apiFetch.mockResolvedValue(challengeResponse);
    await act(async () =>
      root.render(
        <GuestInvoicePdfGate
          documentSpec={documentSpec}
          fileName="paidquick-invoice.pdf"
          onRecipientEmail={() => undefined}
          onValidate={() => true}
        />,
      ),
    );
    await act(async () => container.querySelector('button')?.click());
    const input = container.querySelector<HTMLInputElement>('#guest-invoice-email');
    if (!input) throw new Error('Email field did not render');
    await act(async () => {
      const setInputValue = Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        'value',
      )?.set;
      setInputValue?.call(input, 'person@example.com');
      input.dispatchEvent(new InputEvent('input', { bubbles: true, data: 'person@example.com' }));
    });

    const send = [...container.querySelectorAll('button')].find((button) =>
      button.textContent?.includes('Send confirmation link'),
    );
    if (!send) throw new Error('Send confirmation link button did not render');
    await act(async () => send.click());

    const challengeCalls = apiFetch.mock.calls.filter(
      ([path]) => path === '/api/guest-invoice/challenge',
    );
    expect(challengeCalls).toHaveLength(1);
    expect(container.textContent).toContain('Check your email to finish');
    expect(container.textContent).toContain('Check pe••••@example.com for your confirmation link.');
  });

  it('refreshes the recipient allowance lookup when the email is entered or changed', async () => {
    const onRecipientEmail = vi.fn();
    await act(async () =>
      root.render(
        <GuestInvoicePdfGate
          documentSpec={documentSpec}
          fileName="paidquick-invoice.pdf"
          onRecipientEmail={onRecipientEmail}
          onValidate={() => true}
        />,
      ),
    );
    await act(async () => container.querySelector('button')?.click());
    const input = container.querySelector<HTMLInputElement>('#guest-invoice-email');
    if (!input) throw new Error('Email field did not render');
    const setInputValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;

    for (const email of ['First@Example.Test', 'second@example.test']) {
      await act(async () => {
        setInputValue?.call(input, email);
        input.dispatchEvent(new InputEvent('input', { bubbles: true, data: email }));
      });
    }

    expect(onRecipientEmail).toHaveBeenNthCalledWith(1, 'First@Example.Test');
    expect(onRecipientEmail).toHaveBeenNthCalledWith(2, 'second@example.test');
  });

  it('sends only one request when the guest submits twice before the first response', async () => {
    let resolveRequest: ((value: typeof challengeResponse) => void) | undefined;
    apiFetch.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveRequest = resolve;
        }),
    );
    await act(async () =>
      root.render(
        <GuestInvoicePdfGate
          documentSpec={documentSpec}
          fileName="paidquick-invoice.pdf"
          onRecipientEmail={() => undefined}
          onValidate={() => true}
        />,
      ),
    );
    await act(async () => container.querySelector('button')?.click());
    const input = container.querySelector<HTMLInputElement>('#guest-invoice-email');
    if (!input) throw new Error('Email field did not render');
    await act(async () => {
      const setInputValue = Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        'value',
      )?.set;
      setInputValue?.call(input, 'person@example.com');
      input.dispatchEvent(new InputEvent('input', { bubbles: true, data: 'person@example.com' }));
    });

    const form = container.querySelector('form');
    if (!form) throw new Error('Email request form did not render');
    await act(async () => {
      const submitEvent = () =>
        form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      submitEvent();
      submitEvent();
    });

    const challengeCalls = apiFetch.mock.calls.filter(
      ([path]) => path === '/api/guest-invoice/challenge',
    );
    expect(challengeCalls).toHaveLength(1);
    const requestBody = JSON.parse(challengeCalls[0]?.[1]?.body as string) as {
      requestToken: string;
    };
    expect(requestBody.requestToken).toMatch(/^[a-f0-9]{64}$/);

    await act(async () => {
      resolveRequest?.(challengeResponse);
      await Promise.resolve();
    });
    expect(container.textContent).toContain('Check your email to finish');
    expect(container.textContent).toContain('Confirmation link sent. It expires in 24 hours.');
    expect(container.textContent).toContain('Check pe••••@example.com for your confirmation link.');
  });
});
