import { describe, expect, it } from 'vitest';

import {
  isInstallPromptEligible,
  isPromptDismissed,
  isStandaloneMode,
  PWA_DISMISSAL_COOLDOWN_MS,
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
