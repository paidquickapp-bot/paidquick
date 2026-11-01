// @polsia:user-owned — Spanish index of the "app de facturas para <oficio>" pages.
import type { Metadata } from 'next';
import Link from 'next/link';
import { DocumentLang } from '@/components/custom/document-lang';
import { BreadcrumbJsonLd } from '@/components/custom/seo/structured-data';
import { RememberUiLanguage } from '@/components/custom/ui-language';
import { Button } from '@/components/ui/button';
import {
  spanishTradeLandingPages,
  spanishTradeLandingPath,
  spanishTradeLandingSlugs,
} from '@/lib/business/trade-landing-pages';
import { seoMetadata } from '@/lib/seo';

export const metadata: Metadata = seoMetadata({
  title: 'App de facturas gratis para tu oficio | PaidQuick',
  description:
    'Facturas gratis para cuidado de césped, limpieza, lavado a presión, handyman, pintura, jardinería y contratistas. Agrega Venmo, Cash App o Zelle. Sin registrarte.',
  path: '/es/para',
  locale: 'es_US',
  alternateLocale: ['en_US'],
  languages: { 'en-US': '/for', 'es-US': '/es/para', 'x-default': '/for' },
});

export default function SpanishTradeLandingIndexPage() {
  return (
    <main lang="es" className="min-h-screen overflow-x-clip bg-background text-foreground">
      <DocumentLang lang="es" />
      <RememberUiLanguage language="es" />
      <BreadcrumbJsonLd
        items={[
          { name: 'PaidQuick en español', path: '/es' },
          { name: 'Facturas por oficio', path: '/es/para' },
        ]}
      />
      <section className="mx-auto max-w-5xl px-4 py-12 sm:px-8 sm:py-20">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
            PaidQuick para tu oficio
          </p>
          <a
            href="/for"
            hrefLang="en"
            lang="en"
            className="text-sm font-semibold text-primary underline decoration-primary/30 underline-offset-4"
          >
            Read in English
          </a>
        </div>
        <h1 className="mt-5 font-display text-[2.25rem] leading-[1.06] tracking-tight text-balance sm:text-6xl">
          Una app de facturas gratis para el trabajo que haces
        </h1>
        <p className="mt-6 max-w-3xl text-lg leading-8 text-muted-foreground">
          Una ruta de césped, una limpieza de mudanza y una remodelación de tres semanas se cobran
          diferente. Elige tu oficio para ver conceptos, consejos de cobro y respuestas que van con
          tu trabajo. La herramienta es la misma: gratis, sin límite, PDF al instante y sin
          registrarte.
        </p>
        <ul className="mt-10 grid gap-4 sm:grid-cols-2">
          {spanishTradeLandingSlugs.map((slug) => {
            const page = spanishTradeLandingPages[slug];
            return (
              <li key={slug}>
                <Link
                  href={spanishTradeLandingPath(slug)}
                  className="block h-full rounded-3xl border border-border bg-card p-6 shadow-sm transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4"
                >
                  <span className="block font-display text-2xl tracking-tight">{page.h1}</span>
                  <span className="mt-2 block text-base leading-7 text-muted-foreground">
                    {page.metaDescription}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <Button asChild size="lg" className="h-12 rounded-full px-6 text-base font-semibold">
            <Link href="/invoice?lang=es">Hacer mi factura gratis</Link>
          </Button>
          <Button
            asChild
            size="lg"
            variant="outline"
            className="h-12 rounded-full px-6 text-base font-semibold"
          >
            <Link href="/es/plantillas">Ver plantillas de factura</Link>
          </Button>
        </div>
      </section>
    </main>
  );
}
