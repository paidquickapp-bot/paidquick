// @polsia:user-owned — Spanish index of trade invoice and estimate templates.
import { ArrowRight } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { DocumentLang } from '@/components/custom/document-lang';
import { BreadcrumbJsonLd } from '@/components/custom/seo/structured-data';
import { RememberUiLanguage } from '@/components/custom/ui-language';
import { Button } from '@/components/ui/button';
import {
  spanishEstimateTemplatePages,
  spanishEstimateTemplateSlugs,
  spanishInvoiceTemplatePages,
  spanishInvoiceTemplateSlugs,
} from '@/lib/business/spanish-template-pages';
import { seoMetadata } from '@/lib/seo';

export const metadata: Metadata = seoMetadata({
  title: 'Plantillas de factura y cotización para contratistas, gratis | PaidQuick',
  description:
    'Plantillas en español de facturas y cotizaciones para jardinería, limpieza, pintura, plomería, techos, HVAC y más. Haz tu factura gratis sin registrarte.',
  path: '/es/plantillas',
  locale: 'es_US',
  alternateLocale: ['en_US'],
  languages: {
    'en-US': '/invoice-templates',
    'es-US': '/es/plantillas',
    'x-default': '/invoice-templates',
  },
});

const cardClass =
  'group flex min-h-16 items-center justify-between gap-3 rounded-2xl border border-border bg-card p-5 font-semibold text-card-foreground shadow-[var(--pq-shadow-sm)] transition-colors hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4';

export default function SpanishTemplatesPage() {
  return (
    <main lang="es" className="min-h-screen overflow-x-clip bg-background text-foreground">
      <DocumentLang lang="es" />
      <RememberUiLanguage language="es" />
      <BreadcrumbJsonLd
        items={[
          { name: 'PaidQuick en español', path: '/es' },
          { name: 'Plantillas', path: '/es/plantillas' },
        ]}
      />
      <section className="border-b border-border bg-secondary/45">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-8 sm:py-20">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
            PaidQuick / plantillas en español
          </p>
          <h1 className="mt-5 max-w-4xl font-display text-[2.25rem] leading-[1.06] tracking-tight text-balance sm:text-6xl">
            Plantillas de factura y cotización para tu oficio
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-muted-foreground">
            Ejemplos con artículos de muestra y condiciones de pago que puedes adaptar. Haz tu
            factura gratis, sin registrarte, en inglés o en español para tu cliente.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg" className="h-12 rounded-full px-6 text-base font-semibold">
              <Link href="/invoice?lang=es">
                Hacer una factura gratis
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-6xl gap-14 px-4 py-12 sm:px-8 sm:py-16">
        <section aria-labelledby="plantillas-factura">
          <h2
            id="plantillas-factura"
            className="font-display text-3xl tracking-tight text-balance sm:text-4xl"
          >
            Plantillas de factura
          </h2>
          <p className="mt-3 max-w-2xl leading-7 text-muted-foreground">
            Gratis. Descarga el PDF al instante.
          </p>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {spanishInvoiceTemplateSlugs.map((slug) => (
              <li key={slug}>
                <Link href={`/es/plantilla-factura/${slug}`} className={cardClass}>
                  <span>{spanishInvoiceTemplatePages[slug].trade}</span>
                  <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="plantillas-cotizacion">
          <h2
            id="plantillas-cotizacion"
            className="font-display text-3xl tracking-tight text-balance sm:text-4xl"
          >
            Plantillas de cotización
          </h2>
          <p className="mt-3 max-w-2xl leading-7 text-muted-foreground">
            Las cotizaciones con depósito opcional son parte de PaidQuick Pro.
          </p>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {spanishEstimateTemplateSlugs.map((slug) => (
              <li key={slug}>
                <Link href={`/es/plantilla-cotizacion/${slug}`} className={cardClass}>
                  <span>{spanishEstimateTemplatePages[slug]?.trade}</span>
                  <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <p className="text-sm text-muted-foreground">
          <Link
            href="/invoice-templates"
            hrefLang="en"
            lang="en"
            className="inline-flex min-h-11 items-center font-semibold text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
          >
            English templates
          </Link>
        </p>
      </div>
    </main>
  );
}
