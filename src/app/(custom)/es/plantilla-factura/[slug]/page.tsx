// @polsia:user-owned — Spanish trade-specific invoice template pages.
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
  spanishInvoiceTemplatePage,
  spanishInvoiceTemplatePages,
  spanishInvoiceTemplateSlugs,
  templateLanguageAlternates,
} from '@/lib/business/spanish-template-pages';
import { uiCopy } from '@/lib/i18n/ui-copy';
import { seoMetadata } from '@/lib/seo';

type PageProps = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return spanishInvoiceTemplateSlugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const page = spanishInvoiceTemplatePage(slug);
  if (!page) return {};
  const path = `/es/plantilla-factura/${page.slug}`;
  return seoMetadata({
    title: page.title,
    description: page.description,
    path,
    locale: 'es_US',
    alternateLocale: ['en_US'],
    languages: templateLanguageAlternates(`/invoice-template/${page.enSlug}`, path),
  });
}

export default async function SpanishInvoiceTemplatePage({ params }: PageProps) {
  const { slug } = await params;
  const page = spanishInvoiceTemplatePage(slug);
  if (!page) notFound();
  const pricingSummary = uiCopy('es').auth.pricingSummary(
    PRO_MONTHLY_PRICE_USD,
    PRO_YEARLY_PRICE_USD,
    PRO_YEARLY_SAVINGS_PERCENT,
  );
  const relatedPages =
    page.relatedTrades ??
    spanishInvoiceTemplateSlugs.filter((relatedSlug) => relatedSlug !== page.slug).slice(0, 6);
  const estimate = spanishEstimateTemplatePage(page.slug);

  return (
    <main lang="es" className="min-h-screen overflow-x-clip bg-background text-foreground">
      <DocumentLang lang="es" />
      <RememberUiLanguage language="es" />
      <BreadcrumbJsonLd
        items={[
          { name: 'PaidQuick en español', path: '/es' },
          { name: 'Plantillas', path: '/es/plantillas' },
          {
            name: `Factura de ${page.trade.toLowerCase()}`,
            path: `/es/plantilla-factura/${page.slug}`,
          },
        ]}
      />
      <section className="border-b border-border bg-secondary/45">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-8 sm:py-20 lg:grid-cols-[1fr_20rem] lg:items-end lg:gap-16">
          <div className="min-w-0 max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
              PaidQuick / plantilla por oficio
            </p>
            <h1 className="mt-5 font-display text-[2.25rem] leading-[1.06] tracking-tight text-balance break-words sm:text-6xl">
              {page.title.replace(' | PaidQuick', '')}
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-muted-foreground">
              {page.description}
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Button asChild size="lg" className="h-12 rounded-full px-6 text-base font-semibold">
                <Link href={`/invoice?lang=es&trade=${page.enSlug}`}>Hacer mi factura gratis</Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="h-12 rounded-full px-6 text-base font-semibold"
              >
                <Link href="/signup?plan=monthly">Prueba Pro gratis 7 días</Link>
              </Button>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">{pricingSummary}</p>
          </div>
          <aside className="rounded-3xl border border-border bg-card p-6 shadow-sm">
            <p className="text-sm font-semibold text-primary">
              Hecha para {page.trade.toLowerCase()}
            </p>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              PaidQuick no agrega cargos a la herramienta gratis de facturas. Tu proveedor de pagos
              puede tener sus propias condiciones o cargos.
            </p>
          </aside>
        </div>
      </section>

      <article className="mx-auto max-w-4xl px-4 py-12 sm:px-8 sm:py-20">
        <div className="max-w-3xl space-y-6 text-base leading-8 sm:text-lg sm:leading-9">
          <p>{page.intro}</p>
          {page.details.map((detail) => (
            <p key={detail}>{detail}</p>
          ))}
        </div>

        <section
          className="mt-14 rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8"
          aria-labelledby="datos-factura"
        >
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
            Empieza con claridad
          </p>
          <h2 id="datos-factura" className="mt-3 font-display text-3xl tracking-tight sm:text-4xl">
            Datos que debe llevar tu factura
          </h2>
          <ul className="mt-6 grid gap-3 text-base leading-7 text-muted-foreground sm:grid-cols-2">
            <li className="rounded-2xl bg-secondary/55 p-4">
              El nombre de tu negocio y tus datos de contacto
            </li>
            <li className="rounded-2xl bg-secondary/55 p-4">
              El nombre del cliente y la dirección del servicio
            </li>
            <li className="rounded-2xl bg-secondary/55 p-4">
              Número de factura, fecha de emisión y fecha de vencimiento
            </li>
            <li className="rounded-2xl bg-secondary/55 p-4">
              Trabajo desglosado, cantidad, precio y total
            </li>
          </ul>
        </section>

        <section className="mt-14" aria-labelledby="articulos-muestra">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
            Precios de muestra
          </p>
          <h2
            id="articulos-muestra"
            className="mt-3 font-display text-3xl tracking-tight sm:text-4xl"
          >
            Artículos de ejemplo para adaptar
          </h2>
          <p className="mt-4 max-w-2xl leading-7 text-muted-foreground">
            Son ejemplos solo para el formato. Cámbialos por el trabajo y los precios que acordaste
            con tu cliente.
          </p>
          {page.priceContext ? (
            <p className="mt-3 max-w-3xl rounded-2xl bg-secondary/55 p-4 text-sm leading-6 text-muted-foreground">
              {page.priceContext}
            </p>
          ) : null}
          <div className="mt-6 overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
            <ul className="divide-y divide-border">
              {page.lineItems.map((item) => (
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
        </section>

        <section
          className="mt-14 rounded-3xl bg-primary p-6 text-primary-foreground sm:p-8"
          aria-labelledby="condiciones-pago"
        >
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary-foreground/75">
            Cobra con claridad
          </p>
          <h2
            id="condiciones-pago"
            className="mt-3 font-display text-3xl tracking-tight text-balance sm:text-4xl"
          >
            Condiciones de pago que tu cliente pueda seguir
          </h2>
          <p className="mt-4 max-w-3xl leading-8 text-primary-foreground/90">{page.terms}</p>
        </section>

        <section className="mt-14" aria-labelledby="preguntas">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
            Respuestas rápidas
          </p>
          <h2 id="preguntas" className="mt-3 font-display text-3xl tracking-tight sm:text-4xl">
            Preguntas frecuentes
          </h2>
          <div className="mt-6 divide-y divide-border rounded-3xl border border-border bg-card px-6 shadow-sm sm:px-8">
            {page.faq.map((item) => (
              <details key={item.question} className="group py-5">
                <summary className="cursor-pointer list-none pr-8 font-semibold text-card-foreground marker:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4">
                  {item.question}
                </summary>
                <p className="mt-3 max-w-3xl text-base leading-7 text-muted-foreground">
                  {item.answer}
                </p>
              </details>
            ))}
          </div>
        </section>

        {estimate ? (
          <section
            className="mt-14 rounded-3xl border border-border bg-card p-6 sm:p-8"
            aria-labelledby="cotizacion-oficio"
          >
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
              PaidQuick Pro
            </p>
            <h2
              id="cotizacion-oficio"
              className="mt-3 font-display text-3xl tracking-tight text-balance sm:text-4xl"
            >
              ¿Primero necesitas una cotización?
            </h2>
            <p className="mt-4 max-w-3xl leading-7 text-muted-foreground">{estimate.description}</p>
            <Link
              href={`/es/plantilla-cotizacion/${estimate.slug}`}
              className="mt-5 inline-flex font-semibold text-primary underline-offset-4 hover:underline"
            >
              Ver la plantilla de cotización
            </Link>
          </section>
        ) : null}

        <section className="mt-14 border-t border-border pt-12" aria-labelledby="mas-plantillas">
          <h2 id="mas-plantillas" className="font-display text-3xl tracking-tight sm:text-4xl">
            Más plantillas de factura gratis
          </h2>
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            {relatedPages.map((relatedSlug) => (
              <Link
                key={relatedSlug}
                href={`/es/plantilla-factura/${relatedSlug}`}
                className="rounded-2xl border border-border bg-card p-5 font-semibold text-card-foreground transition-colors hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4"
              >
                {spanishInvoiceTemplatePages[relatedSlug].trade}
              </Link>
            ))}
          </div>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Button asChild variant="outline">
              <Link href="/es/plantillas">Ver todas las plantillas</Link>
            </Button>
            <Button asChild>
              <Link href={`/invoice?lang=es&trade=${page.enSlug}`}>
                Abrir la herramienta gratis de facturas
              </Link>
            </Button>
          </div>
          <p className="mt-8 text-sm text-muted-foreground">
            <Link
              href={`/invoice-template/${page.enSlug}`}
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
