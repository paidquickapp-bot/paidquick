// @polsia:user-owned — header account buttons follow the page language.
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/components/custom/dashboard/use-retryable-session', () => ({
  useRetryableSession: () => ({
    data: null,
    isPending: true,
    isRetryableError: false,
    retrySession: vi.fn(),
  }),
}));
vi.mock('@/lib/business/auth-sign-out', () => ({ signOutAndRedirect: vi.fn() }));

import { AuthNav } from '@/components/custom/auth-nav';
import { headerLanguage } from '@/components/custom/site-nav';

describe('AuthNav language', () => {
  it('shows Spanish labels when language is es', () => {
    const html = renderToStaticMarkup(<AuthNav optimisticSignedOut language="es" />);
    expect(html).toContain('Entrar');
    expect(html).toContain('Regístrate');
    expect(html).not.toContain('Log in');
  });

  it('keeps English by default', () => {
    const html = renderToStaticMarkup(<AuthNav optimisticSignedOut />);
    expect(html).toContain('Log in');
    expect(html).toContain('Sign up');
  });

  it('picks the header language from the path and saved preference', () => {
    expect(headerLanguage('/es', null)).toBe('es');
    expect(headerLanguage('/es/para/pintura', 'en')).toBe('es');
    expect(headerLanguage('/invoice', 'es')).toBe('es');
    expect(headerLanguage('/invoice', 'en')).toBe('en');
    expect(headerLanguage('/pro', 'es')).toBe('en');
  });
});
