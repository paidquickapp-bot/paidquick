// @polsia:user-owned — Spanish UI for the free invoice tool (server render).
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/auth-client', () => ({
  useSession: () => ({ data: null, isPending: false }),
}));
vi.mock('@/lib/api-client', () => ({ apiFetch: vi.fn() }));
vi.mock('@/components/custom/invoice-send-dialog', () => ({
  InvoiceSendDialog: () => null,
}));
vi.mock('@/components/custom/pdf-download-button', () => ({
  PdfDownloadButton: ({ endpoint, children }: { endpoint: string; children: React.ReactNode }) => (
    <button type="button" data-endpoint={endpoint}>
      {children}
    </button>
  ),
}));

import { InvoiceEditor } from '@/components/custom/invoice-editor';
import { InvoicePageIntro } from '@/components/custom/invoice-page-copy';
import { UiLanguageProvider } from '@/components/custom/ui-language';

function render(language: 'en' | 'es') {
  return renderToStaticMarkup(
    <UiLanguageProvider initialLanguage={language}>
      <InvoicePageIntro />
      <InvoiceEditor />
    </UiLanguageProvider>,
  );
}

describe('invoice editor in Spanish', () => {
  it('renders the tool chrome, sections and buttons in Spanish', () => {
    const markup = render('es');
    for (const text of [
      'Haz tu factura gratis',
      'Idioma del sitio',
      'Idioma de la factura',
      'Datos de la factura',
      'Nombre de tu negocio',
      'Cliente',
      'Nombre del cliente',
      'Descripción',
      'Cantidad',
      'Precio',
      'Agregar artículo',
      'Cómo te pagan',
      'Más opciones',
      'Plantilla',
      'Clásica',
      'Disponible con PaidQuick Pro',
      'Descargar PDF',
      'Envíame una copia de esta factura y unos consejos cortos para cobrar (opcional).',
      'Vista previa',
      'Neto a 15 días',
    ]) {
      expect(markup, text).toContain(text);
    }
    for (const english of [
      'Invoice details',
      'Your business name',
      'Add line item',
      'More options',
      'Download PDF',
      'Payment info',
      'Available with PaidQuick Pro',
    ]) {
      expect(markup, english).not.toContain(english);
    }
  });

  it('defaults the customer document language to Spanish but keeps both switches', () => {
    const markup = render('es');
    // Both fieldsets offer English / Español; the document toggle starts on Español.
    expect(markup.match(/>Español</g)?.length).toBeGreaterThanOrEqual(2);
    expect(markup).toMatch(/aria-pressed="true"[^>]*>Español</);
    // The preview paper uses the Spanish placeholder names.
    expect(markup).toContain('Su negocio');
  });

  it('keeps the English UI unchanged without a Spanish preference', () => {
    const markup = render('en');
    expect(markup).toContain('Site language');
    expect(markup).toContain('Invoice language');
    expect(markup).toContain('Your business name');
    expect(markup).toContain('Download PDF');
    expect(markup).toContain('Your business');
  });
});
