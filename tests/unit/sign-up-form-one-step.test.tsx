// @polsia:user-owned — one-step sign-up (William, Dec 15, 2026): email + password only.
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SignUpForm } from '@/components/custom/sign-up-form';
import { UiLanguageProvider } from '@/components/custom/ui-language';
import { SIGNUP_PREFILL_STORAGE_KEY } from '@/lib/business/signup-prefill';

const calls = vi.hoisted(() => ({ signUp: [] as Array<Record<string, unknown>> }));
vi.mock('@/lib/auth-client', () => ({
  signUp: {
    email: (input: Record<string, unknown>) => {
      calls.signUp.push(input);
      return Promise.resolve({ error: { message: 'stop here' } });
    },
  },
}));
vi.mock('@/lib/business/product-events-client', () => ({ trackSignupEvent: () => undefined }));
vi.mock('@/lib/business/tiktok-pixel', () => ({ trackTikTokEvent: () => false }));
vi.mock('@/lib/business/meta-pixel', () => ({ trackMetaEvent: () => false }));
vi.mock('@/lib/business/google-ads', () => ({ isGoogleAdsTagLoaded: () => false }));
vi.mock('@/lib/business/campaign-attribution', () => ({ captureCampaignAttribution: () => {} }));

function el<T extends Element>(root: ParentNode, selector: string): T {
  const found = root.querySelector<T>(selector);
  if (!found) throw new Error(`missing ${selector}`);
  return found;
}

function setValue(input: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
  setter?.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

describe('SignUpForm (one-step)', () => {
  let container: HTMLDivElement;
  let root: ReturnType<typeof createRoot>;

  beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    window.sessionStorage.clear();
    calls.signUp = [];
    container = document.createElement('div');
    document.body.append(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  async function render() {
    await act(async () => {
      root.render(
        <UiLanguageProvider initialLanguage="en">
          <SignUpForm />
        </UiLanguageProvider>,
      );
    });
  }

  it('asks only for email and password (plus the unchecked marketing box)', async () => {
    await render();
    const inputs = [...container.querySelectorAll('input')].map((i) => `${i.name}:${i.type}`);
    expect(inputs).toEqual(['email:email', 'password:password', 'marketingOptIn:checkbox']);
    expect(container.querySelector<HTMLInputElement>('#sign-up-marketing-opt-in')?.checked).toBe(
      false,
    );
  });

  it('sends a name derived from the email when no business name was carried over', async () => {
    await render();
    await act(async () => {
      setValue(el<HTMLInputElement>(container, '#sign-up-email'), 'maria@example.com');
      setValue(el<HTMLInputElement>(container, '#sign-up-password'), 'long-password-1');
    });
    await act(async () => {
      container
        .querySelector('form')!
        .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    expect(calls.signUp[0]).toMatchObject({ name: 'maria', email: 'maria@example.com' });
  });

  it('uses the business name typed on the free invoice', async () => {
    window.sessionStorage.setItem(
      SIGNUP_PREFILL_STORAGE_KEY,
      JSON.stringify({ businessName: 'Rivera Painting Co.', email: 'r@example.com' }),
    );
    await render();
    await act(async () => {
      setValue(el<HTMLInputElement>(container, '#sign-up-password'), 'long-password-1');
    });
    await act(async () => {
      container
        .querySelector('form')!
        .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    expect(calls.signUp[0]).toMatchObject({ name: 'Rivera Painting Co.', email: 'r@example.com' });
  });
});
