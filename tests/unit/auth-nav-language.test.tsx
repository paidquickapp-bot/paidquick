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
    expect(html).toContain('Únete');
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

  it('follows ?lang= on bilingual pages over the saved preference (LANG-HDR-1)', () => {
    expect(headerLanguage('/invoice', 'es', 'en')).toBe('en');
    expect(headerLanguage('/signup', 'es', 'en')).toBe('en');
    expect(headerLanguage('/login', 'es', 'EN')).toBe('en');
    expect(headerLanguage('/invoice', 'en', 'es')).toBe('es');
    expect(headerLanguage('/invoice', null, 'es-MX')).toBe('es');
    expect(headerLanguage('/invoice', 'es', 'xx')).toBe('es');
    expect(headerLanguage('/invoice', 'es', null)).toBe('es');
    expect(headerLanguage('/pro', 'es', 'es')).toBe('en');
    expect(headerLanguage('/es', 'en', 'en')).toBe('es');
  });
});
