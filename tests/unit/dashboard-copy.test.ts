// @polsia:user-owned — Pro dashboard dictionary parity, Spanish terms and language detection.
import { describe, expect, it } from 'vitest';
import {
  DASHBOARD_COPY,
  dashboardLocale,
  formatDashboardDate,
  formatDashboardMoney,
} from '@/lib/i18n/dashboard-copy';
import { uiLanguageFromAcceptLanguage } from '@/lib/i18n/ui-language';

type Shape = string | { [key: string]: Shape };

function shape(value: unknown): Shape {
  if (typeof value === 'string') return 'string';
  if (typeof value === 'function') return `function/${value.length}`;
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, shape((value as Record<string, unknown>)[key])]),
    );
  }
  return typeof value;
}

function leaves(value: unknown, path = ''): [string, unknown][] {
  if (value && typeof value === 'object') {
    return Object.entries(value).flatMap(([key, child]) =>
      leaves(child, path ? `${path}.${key}` : key),
    );
  }
  return [[path, value]];
}

/** Calls every copy function with sample arguments so templates are checked too. */
function rendered(value: unknown): [string, string][] {
  return leaves(value).flatMap(([path, leaf]): [string, string][] => {
    if (typeof leaf === 'string') return [[path, leaf]];
    if (typeof leaf === 'function') {
      const args = Array.from({ length: leaf.length }, (_, index) =>
        path.endsWith('statusDisclosure') && index === 0 ? 'trialing' : 2,
      );
      return [[path, String(leaf(...args))]];
    }
    return [];
  });
}

describe('dashboard copy dictionary', () => {
  it('has identical keys (and function arities) in English and Spanish', () => {
    expect(shape(DASHBOARD_COPY.es)).toEqual(shape(DASHBOARD_COPY.en));
  });

  it('has no empty strings', () => {
    for (const language of ['en', 'es'] as const) {
      for (const [path, value] of rendered(DASHBOARD_COPY[language])) {
        expect(value.trim(), `${language}.${path}`).not.toBe('');
      }
    }
  });

  it('uses the agreed contractor Spanish terms and keeps brand names', () => {
    const es = DASHBOARD_COPY.es;
    for (const [path, value] of rendered(es)) {
      // Estimates are always "cotización", matching the Spanish PDF.
      expect(value, path).not.toMatch(/estimado/i);
    }
    expect(es.payments.title).toBe('Quién todavía te debe');
    expect(es.invoices.totalOutstanding).toBe('Saldo pendiente total');
    expect(es.invoices.statusOverdue).toBe('Vencida');
    expect(es.invoices.statusPaid).toBe('Pagada');
    expect(es.reminders.trigger).toBe('Recordatorios');
    expect(es.estimates.sendSecureLink).toBe('Enviar enlace seguro');
    expect(es.nav.estimates).toBe('Cotizaciones');
    expect(es.home.choosePlan).toBe('Elige tu plan · desde $5/mes');
    expect(es.home.pricingLine).toContain('$5/mes o $39/año');
    expect(es.home.startTrial).toContain('prueba gratis de 7 días · sin tarjeta');
    expect(es.manualPayment.methodZelle).toBe('Zelle');
  });

  it('formats Spanish dates with es-US and keeps US money format', () => {
    expect(dashboardLocale('es')).toBe('es-US');
    expect(dashboardLocale('en')).toBe('en-US');
    expect(formatDashboardMoney(123450, 'USD', 'es')).toBe('$1,234.50');
    expect(
      formatDashboardDate('2026-03-05T12:00:00Z', 'es', { dateStyle: 'medium', timeZone: 'UTC' }),
    ).toMatch(/^5 mar/);
    expect(
      formatDashboardDate('2026-03-05T12:00:00Z', 'en', { dateStyle: 'medium', timeZone: 'UTC' }),
    ).toBe('Mar 5, 2026');
    expect(formatDashboardDate('not a date', 'es')).toBe('');
  });
});

describe('dashboard language detection', () => {
  it('picks Spanish only when Accept-Language prefers it', () => {
    expect(uiLanguageFromAcceptLanguage('es-MX,es;q=0.9,en;q=0.8')).toBe('es');
    expect(uiLanguageFromAcceptLanguage('es')).toBe('es');
    expect(uiLanguageFromAcceptLanguage('en-US,en;q=0.9,es;q=0.8')).toBe('en');
    expect(uiLanguageFromAcceptLanguage('en;q=0.5, es-US;q=0.9')).toBe('es');
    expect(uiLanguageFromAcceptLanguage('fr-FR')).toBe('en');
    expect(uiLanguageFromAcceptLanguage('')).toBe('en');
    expect(uiLanguageFromAcceptLanguage(null)).toBe('en');
    expect(uiLanguageFromAcceptLanguage('estonian')).toBe('en');
  });
});
