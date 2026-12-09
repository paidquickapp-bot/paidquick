import { describe, expect, it } from 'vitest';

import {
  isInstallPromptEligible,
  isPromptDismissed,
  isStandaloneMode,
  PWA_DISMISSAL_COOLDOWN_MS,
  pwaInstallCopy,
  pwaInstallLanguage,
  shouldSuppressInstallPrompt,
  supportsIosAddToHomeScreen,
} from '../../src/lib/business/pwa';

describe('PWA install state', () => {
  it('recognizes standalone display modes from either browser signal', () => {
    expect(isStandaloneMode(true, false)).toBe(true);
    expect(isStandaloneMode(false, true)).toBe(true);
    expect(isStandaloneMode(false, false)).toBe(false);
  });

  it('keeps a dismissal for the bounded cooldown and allows it after expiry', () => {
    const dismissedAt = String(1_000_000);
    expect(isPromptDismissed(dismissedAt, 1_000_000 + PWA_DISMISSAL_COOLDOWN_MS - 1)).toBe(true);
    expect(isPromptDismissed(dismissedAt, 1_000_000 + PWA_DISMISSAL_COOLDOWN_MS)).toBe(false);
    expect(isPromptDismissed('not-a-date', 1_000_000)).toBe(false);
  });

  it('waits 14 days after a dismissal', () => {
    expect(PWA_DISMISSAL_COOLDOWN_MS).toBe(14 * 24 * 60 * 60 * 1000);
  });

  it('never offers installation on a first visit before a download or sign-in', () => {
    expect(isInstallPromptEligible({ signedIn: false, hasDownloadedInvoice: false })).toBe(false);
    expect(isInstallPromptEligible({ signedIn: false, hasDownloadedInvoice: true })).toBe(true);
    expect(isInstallPromptEligible({ signedIn: true, hasDownloadedInvoice: false })).toBe(true);
  });

  it('suppresses install UI over dashboard and auth flows', () => {
    expect(shouldSuppressInstallPrompt('/dashboard')).toBe(false);
    expect(shouldSuppressInstallPrompt('/dashboard/payments')).toBe(true);
    expect(shouldSuppressInstallPrompt('/login')).toBe(true);
    expect(shouldSuppressInstallPrompt('/invoice')).toBe(false);
  });

  it('detects iOS home-screen support including touch Mac identification', () => {
    expect(
      supportsIosAddToHomeScreen('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)'),
    ).toBe(true);
    expect(supportsIosAddToHomeScreen('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 5)).toBe(
      true,
    );
    expect(supportsIosAddToHomeScreen('Mozilla/5.0 (X11; Linux x86_64)', 0)).toBe(false);
  });
});

describe('PWA install prompt language', () => {
  it('follows the page language from <html lang>', () => {
    expect(pwaInstallLanguage('es')).toBe('es');
    expect(pwaInstallLanguage('es-US')).toBe('es');
    expect(pwaInstallLanguage('en')).toBe('en');
    expect(pwaInstallLanguage('')).toBe('en');
    expect(pwaInstallLanguage(null)).toBe('en');
  });

  it('shows Spanish text on Spanish pages and keeps the English text unchanged', () => {
    expect(pwaInstallCopy('es').title).toBe('Agrega PaidQuick a tu pantalla de inicio');
    expect(pwaInstallCopy('es').notNow).toBe('Ahora no');
    expect(pwaInstallCopy('es').install).toBe('Instalar');
    expect(pwaInstallCopy('en').title).toBe('Add PaidQuick to your home screen');
    expect(pwaInstallCopy('en').notNow).toBe('Not now');
  });

  it('has every English string translated', () => {
    const en = pwaInstallCopy('en');
    const es = pwaInstallCopy('es');
    for (const key of Object.keys(en) as (keyof typeof en)[]) {
      if (key === 'iosSafariLabel') continue;
      if (typeof en[key] === 'string') expect(es[key]).not.toBe(en[key]);
    }
    expect(es.notNowHint(14)).toContain('14 días');
  });
});
