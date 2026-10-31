// @polsia:user-owned — UI dictionary parity and language-preference helpers.
import { describe, expect, it } from 'vitest';
import { translateUiMessage, UI_COPY } from '@/lib/i18n/ui-copy';
import {
  readUiLanguageCookie,
  resolveUiLanguage,
  uiLanguageCookieString,
} from '@/lib/i18n/ui-language';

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

describe('UI copy dictionary', () => {
  it('has identical keys (and function arities) in English and Spanish', () => {
    expect(shape(UI_COPY.es)).toEqual(shape(UI_COPY.en));
  });

  it('has no empty strings', () => {
    for (const language of ['en', 'es'] as const) {
      for (const [path, value] of leaves(UI_COPY[language])) {
        if (typeof value === 'string') expect(value.trim(), `${language}.${path}`).not.toBe('');
      }
    }
  });

  it('uses the agreed contractor Spanish terms', () => {
    const es = UI_COPY.es;
    expect(es.editor.downloadPdf).toBe('Descargar PDF');
    expect(es.editor.addLine).toBe('Agregar artículo');
    expect(es.editor.businessName).toBe('Nombre de tu negocio');
    expect(es.editor.billTo).toBe('Cliente');
    expect(es.editor.quantity).toBe('Cantidad');
    expect(es.editor.price).toBe('Precio');
    expect(es.editor.paymentInfo).toBe('Cómo te pagan');
    expect(es.editor.moreOptions).toBe('Más opciones');
    expect(es.common.siteLanguage).toBe('Idioma del sitio');
    expect(es.editor.invoiceLanguage).toBe('Idioma de la factura');
    // Estimates are always "cotización", matching the Spanish PDF ("COTIZACIÓN").
    for (const [path, value] of leaves(es)) {
      if (typeof value === 'string') expect(value, path).not.toMatch(/estimado/i);
    }
    expect(es.editor.estimateNumber).toBe('Número de cotización');
  });

  it('translates shared English validation messages for the Spanish UI', () => {
    expect(translateUiMessage('Enter your client name.', 'es')).toBe(
      'Escribe el nombre de tu cliente.',
    );
    expect(translateUiMessage('Use a USD amount.', 'es')).toBe('Escribe un monto en USD.');
    expect(translateUiMessage('Use a quantity above 0.', 'es')).toBe(
      'Usa una cantidad mayor que 0.',
    );
    expect(translateUiMessage('Enter your client name.', 'en')).toBe('Enter your client name.');
    expect(translateUiMessage('Something new', 'es')).toBe('Something new');
    expect(translateUiMessage(undefined, 'es')).toBeUndefined();
  });
});

describe('UI language preference', () => {
  it('prefers ?lang= over the pq_lang cookie and defaults to English', () => {
    expect(resolveUiLanguage({ langParam: 'es', cookieValue: 'en' })).toBe('es');
    expect(resolveUiLanguage({ langParam: null, cookieValue: 'es' })).toBe('es');
    expect(resolveUiLanguage({ langParam: 'fr', cookieValue: null })).toBe('en');
    expect(resolveUiLanguage({ langParam: ['es-MX'] })).toBe('es');
    expect(resolveUiLanguage({})).toBe('en');
  });

  it('reads and writes the pq_lang cookie', () => {
    expect(readUiLanguageCookie('a=1; pq_lang=es; b=2')).toBe('es');
    expect(readUiLanguageCookie('pq_lang=xx')).toBeNull();
    expect(readUiLanguageCookie('')).toBeNull();
    expect(uiLanguageCookieString('es')).toMatch(
      /^pq_lang=es; Path=\/; Max-Age=\d+; SameSite=Lax$/,
    );
  });
});
