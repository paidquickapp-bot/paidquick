// @polsia:user-owned — Spanish trade template content and sitemap entries.
import { describe, expect, it } from 'vitest';
import { estimateTemplatePages } from '@/lib/business/estimate-template-pages';
import { invoiceTemplatePages, invoiceTemplateSlugs } from '@/lib/business/invoice-template-pages';
import {
  spanishEstimateTemplatePages,
  spanishEstimateTemplateSlugs,
  spanishInvoiceTemplatePages,
  spanishInvoiceTemplateSlugs,
} from '@/lib/business/spanish-template-pages';
import { seoRoutes } from '@/lib/seo-routes';

describe('Spanish template pages', () => {
  it('translates every English invoice trade exactly once', () => {
    const englishTwins = spanishInvoiceTemplateSlugs.map(
      (slug) => spanishInvoiceTemplatePages[slug].enSlug,
    );
    expect([...englishTwins].sort()).toEqual([...invoiceTemplateSlugs].sort());
    for (const slug of spanishInvoiceTemplateSlugs) {
      const page = spanishInvoiceTemplatePages[slug];
      const english = invoiceTemplatePages[page.enSlug];
      expect(page.slug).toBe(slug);
      expect(page.lineItems).toHaveLength(english.lineItems.length);
      expect(page.faq).toHaveLength(english.faq.length);
      expect(Boolean(page.priceContext)).toBe(Boolean(english.priceContext));
      for (const related of page.relatedTrades ?? []) {
        expect(spanishInvoiceTemplatePages[related]).toBeDefined();
      }
    }
  });

  it('keeps upgraded Spanish pages in step with the English worked example and sample lines', () => {
    const upgraded = spanishInvoiceTemplateSlugs.filter(
      (slug) => spanishInvoiceTemplatePages[slug].workedExample,
    );
    for (const slug of [
      'limpieza',
      'pintura',
      'lavado-a-presion',
      'electricista',
      'control-de-plagas',
      'servicio-de-arboles',
      'techos',
      'pisos',
      'cercas',
      'drywall',
      'plomeria',
      'jardineria',
      'aire-acondicionado',
      'remodelacion',
    ]) {
      expect(upgraded).toContain(slug);
    }
    for (const slug of upgraded) {
      const page = spanishInvoiceTemplatePages[slug];
      const english = invoiceTemplatePages[page.enSlug];
      const example = page.workedExample;
      expect(english.workedExample).toBeDefined();
      if (!example || !english.workedExample) continue;
      expect(page.h1).toMatch(/^Plantilla de factura de .* gratis$/);
      expect(page.lead).toBeTruthy();
      expect(page.whatToInclude?.items).toHaveLength(english.whatToInclude?.items.length ?? 0);
      expect(example.total).toBe(english.workedExample.total);
      expect(example.lines.map((line) => line.amount)).toEqual(
        english.workedExample.lines.map((line) => line.amount),
      );
      const cents = (value: string) => Math.round(Number(value.replace(/[$,]/g, '')) * 100);
      const sum = example.lines.reduce((total, line) => total + cents(line.amount), 0);
      expect(sum).toBe(cents(example.total));
      expect(page.lineItems.map((item) => item.example.split('=')[1]?.trim())).toEqual(
        english.lineItems.map((item) => item.example.split('=')[1]?.trim()),
      );
      expect(JSON.stringify(page)).toMatch(/Con PaidQuick Pro/);
    }
  });

  it('translates the estimate (cotización) templates', () => {
    for (const slug of spanishEstimateTemplateSlugs) {
      const page = spanishEstimateTemplatePages[slug];
      expect(page).toBeDefined();
      if (!page) continue;
      expect(page.title).toMatch(/cotización/i);
      expect(page.items).toHaveLength(estimateTemplatePages[page.enSlug].items.length);
    }
    expect(spanishEstimateTemplateSlugs).toHaveLength(Object.keys(estimateTemplatePages).length);
  });

  it('lists the Spanish pages in the sitemap with hreflang alternates', async () => {
    const routes = await seoRoutes();
    const byPath = new Map(routes.map((route) => [route.path, route]));
    expect(byPath.get('/es/plantillas')?.alternates?.languages).toBeDefined();
    const lawn = byPath.get('/es/plantilla-factura/cuidado-de-cesped');
    expect(lawn?.alternates?.languages).toMatchObject({
      'en-US': expect.stringMatching(/\/invoice-template\/lawn-care$/),
      'es-US': expect.stringMatching(/\/es\/plantilla-factura\/cuidado-de-cesped$/),
    });
    expect(byPath.get('/es/plantilla-cotizacion/pintura')).toBeDefined();
    expect(byPath.get('/invoice-template/lawn-care')?.alternates?.languages).toMatchObject({
      'es-US': expect.stringMatching(/\/es\/plantilla-factura\/cuidado-de-cesped$/),
    });
  });
});
