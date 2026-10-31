// @polsia:user-owned — Spanish trade-specific estimate (cotización) template pages.
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { DocumentLang } from '@/components/custom/document-lang';
import { BreadcrumbJsonLd } from '@/components/custom/seo/structured-data';
import { RememberUiLanguage } from '@/components/custom/ui-language';
import { Button } from '@/components/ui/button';
import {
  PRO_MONTHLY_PRICE_USD,
  PRO_YEARLY_PRICE_USD,
  PRO_YEARLY_SAVINGS_PERCENT,
} from '@/lib/business/pro';
import {
  spanishEstimateTemplatePage,
  spanishEstimateTemplateSlugs,
  templateLanguageAlternates,
} from '@/lib/business/spanish-template-pages';
import { uiCopy } from '@/lib/i18n/ui-copy';
import { seoMetadata } from '@/lib/seo';

type PageProps = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return spanishEstimateTemplateSlugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const page = spanishEstimateTemplatePage(slug);
  if (!page) return {};
  const path = `/es/plantilla-cotizacion/${page.slug}`;
  return seoMetadata({
    title: `${page.title} | PaidQuick`,
    description: page.description,
    path,
    locale: 'es_US',
    alternateLocale: ['en_US'],
    languages: templateLanguageAlternates(`/estimate-template/${page.enSlug}`, path),
  });
}

export default async function SpanishEstimateTemplatePage({ params }: PageProps) {
  const { slug } = await params;
  const page = spanishEstimateTemplatePage(slug);
  if (!page) notFound();
  const pricingSummary = uiCopy('es').auth.pricingSummary(
    PRO_MONTHLY_PRICE_USD,
    PRO_YEARLY_PRICE_USD,
    PRO_YEARLY_SAVINGS_PERCENT,
  );

  return (
    <main lang="es" className="min-h-screen overflow-x-clip bg-background text-foreground">
      <DocumentLang lang="es" />
      <RememberUiLanguage language="es" />
      <BreadcrumbJsonLd
        items={[
          { name: 'PaidQuick en español', path: '/es' },
          { name: 'Plantillas', path: '/es/plantillas' },
          { name: page.title, path: `/es/plantilla-cotizacion/${page.slug}` },
        ]}
      />
      <section className="border-b border-border bg-secondary/45">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-8 sm:py-20">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
            PaidQuick Pro / plantilla de cotización
          </p>
          <h1 className="mt-5 max-w-4xl font-display text-[2.25rem] leading-[1.06] tracking-tight text-balance break-words sm:text-6xl">
            {page.title}
          </h1>
          <p className="mt-6 max-w-3xl text-lg leading-8 text-muted-foreground">{page.intro}</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Button asChild size="lg" className="h-12 rounded-full px-6 text-base font-semibold">
              <Link href="/signup?plan=monthly">Prueba Pro gratis 7 días</Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="h-12 rounded-full px-6 text-base font-semibold"
            >
              <Link href="/invoice?lang=es">Hacer una factura gratis</Link>
            </Button>
          </div>
          <p className="mt-3 text-sm text-muted-foreground">{pricingSummary}</p>
        </div>
      </section>
      <article className="mx-auto max-w-4xl px-4 py-12 sm:px-8 sm:py-16">
        <section aria-labelledby="alcance">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
            Guía de la cotización
          </p>
          <h2
            id="alcance"
            className="mt-3 font-display text-3xl tracking-tight text-balance sm:text-4xl"
          >
            Describe el trabajo antes de empezar
          </h2>
          <p className="mt-4 max-w-3xl text-base leading-8 text-muted-foreground">{page.scope}</p>
          <div className="mt-7 overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
            <ul className="divide-y divide-border">
              {page.items.map((item) => (
                <li
                  key={item.label}
                  className="flex flex-col gap-1 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-6"
                >
                  <span className="font-semibold text-card-foreground">{item.label}</span>
                  <span className="text-sm text-muted-foreground">{item.example}</span>
                </li>
              ))}
            </ul>
          </div>
          <p className="mt-4 text-sm leading-6 text-muted-foreground">
            Artículos de ejemplo. Confirma el alcance y los montos con tu cliente antes de enviar la
            cotización.
          </p>
        </section>
        <section
          className="mt-10 rounded-3xl border border-border bg-card p-6 sm:p-8"
          aria-labelledby="cotizaciones-pro"
        >
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
            PaidQuick Pro
          </p>
          <h2
            id="cotizaciones-pro"
            className="mt-3 font-display text-3xl tracking-tight text-balance sm:text-4xl"
          >
            Cotizaciones con depósito opcional
          </h2>
          <p className="mt-4 max-w-3xl leading-7 text-muted-foreground">
            Con PaidQuick Pro preparas cotizaciones para que tu cliente las revise y puedes pedir un
            depósito opcional como parte de la cotización. Tu cliente la ve en español si eliges
            español como idioma de la cotización. Empieza la prueba desde el registro para probarlo
            en tu cuenta.
          </p>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Button asChild variant="outline">
              <Link href={`/es/plantilla-factura/${page.slug}`}>
                Ver la plantilla de factura de {page.trade.toLowerCase()}
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/es/plantillas">Ver todas las plantillas</Link>
            </Button>
          </div>
          <p className="mt-8 text-sm text-muted-foreground">
            <Link
              href={`/estimate-template/${page.enSlug}`}
              hrefLang="en"
              lang="en"
              className="inline-flex min-h-11 items-center font-semibold text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
            >
              English version
            </Link>
          </p>
        </section>
      </article>
    </main>
  );
}
