// @polsia:user-owned — Spanish landing page for Spanish-speaking contractors.

import { ArrowRight, Check } from 'lucide-react';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { DocumentLang } from '@/components/custom/document-lang';
import { FounderStory } from '@/components/custom/founder-story';
import { HomeDemoVideo } from '@/components/custom/home-demo-video';
import { RememberUiLanguage, UiLanguageLink } from '@/components/custom/ui-language';
import { Button } from '@/components/ui/button';
import { TRADE_STARTER_OPTIONS } from '@/lib/business/trade-starter-options';
import { homeLanguageAlternates, seoMetadata } from '@/lib/seo';

export const metadata: Metadata = seoMetadata({
  title: 'Facturas gratis para contratistas, en inglés o en español | PaidQuick',
  description:
    'Haz una factura gratis sin registrarte y descarga el PDF al instante. Agrega Venmo, Cash App, Zelle o PayPal. Pro: cotizaciones con depósito y recordatorios por $5 al mes o $39 al año.',
  path: '/es',
  image: '/sample-invoice-og.png?v=2',
  locale: 'es_US',
  alternateLocale: ['en_US'],
  languages: homeLanguageAlternates,
});

const benefits = [
  {
    title: 'Factura gratis, sin registrarte',
    body: 'Haz todas las facturas que necesites. No tienes que crear una cuenta.',
  },
  {
    title: 'Descarga el PDF al instante',
    body: 'Llena los datos, descarga el PDF y mándaselo a tu cliente como prefieras.',
  },
  {
    title: 'Agrega Venmo, Cash App, Zelle o PayPal',
    body: 'Tu cliente te paga directo a ti. PaidQuick nunca toca tu dinero.',
  },
  {
    title: 'Tú en español. Tu cliente en inglés.',
    body: 'Llénala en español. Con un toque, los títulos, fechas, condiciones y los artículos de tu oficio cambian a inglés.',
  },
] as const;

const proFeatures = [
  'Cotizaciones con depósito',
  'Recordatorios de pago automáticos',
  'Tu logo y todas las plantillas',
  'Pagos con tarjeta a través de tu propia cuenta de Stripe',
] as const;

const primaryButton = 'h-12 w-full rounded-full px-6 text-base font-semibold sm:w-auto';
const secondaryButton =
  'h-12 w-full rounded-full border-foreground px-6 text-base font-semibold sm:w-auto';

export default function SpanishLandingPage() {
  return (
    <main lang="es" className="relative isolate overflow-x-clip">
      <DocumentLang lang="es" />
      <RememberUiLanguage language="es" />
      <div className="mx-auto flex w-full max-w-[70rem] flex-col gap-14 px-4 py-12 sm:gap-20 sm:px-6 sm:py-20">
        <header className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-16">
          <div className="flex flex-col items-start gap-6">
            <p className="inline-flex items-center gap-2 text-[0.8125rem] font-semibold uppercase tracking-[0.08em] text-muted-foreground before:size-1.5 before:rounded-full before:bg-[var(--pq-orange)] before:content-['']">
              PaidQuick en español
            </p>
            <h1 className="max-w-[16ch] font-serif text-[2.5rem] font-[450] leading-[1.06] tracking-[-0.025em] text-balance text-foreground sm:text-5xl lg:text-6xl">
              Tú en español. <em>Tu cliente en inglés.</em>
            </h1>
            <p className="max-w-[60ch] text-[1.0625rem] leading-7 text-muted-foreground sm:text-lg sm:leading-8">
              Factura gratis para contratistas, desde tu teléfono. Llénala en español y cámbiala a
              inglés con un toque. Sin registrarte y sin tarjeta.
            </p>
            <nav aria-label="Empieza con tu oficio" className="w-full">
              <p className="mb-2 text-sm font-semibold text-foreground">Empieza con tu oficio:</p>
              <ul className="flex flex-wrap gap-2">
                {TRADE_STARTER_OPTIONS.slice(0, 6).map((option) => (
                  <li key={option.slug}>
                    <Link
                      href={`/invoice?trade=${option.slug}&lang=es`}
                      className="inline-flex min-h-10 items-center rounded-full border border-border bg-card px-4 text-sm font-semibold text-foreground transition-colors hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {option.es}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link
                    href="/es/plantillas"
                    className="inline-flex min-h-10 items-center rounded-full px-3 text-sm font-semibold text-primary underline underline-offset-4"
                  >
                    Más oficios
                  </Link>
                </li>
              </ul>
            </nav>
            <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
              <Button asChild size="lg" className={primaryButton}>
                <Link href="/invoice?lang=es">
                  Hacer una factura gratis
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className={secondaryButton}>
                <Link href="/signup?plan=monthly&lang=es">Prueba Pro gratis 7 días</Link>
              </Button>
            </div>
            <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-muted-foreground">
              <li className="inline-flex items-center gap-1.5">
                <Check aria-hidden="true" className="size-4 text-foreground" />
                Sin tarjeta
              </li>
              <li className="inline-flex items-center gap-1.5">
                <Check aria-hidden="true" className="size-4 text-foreground" />
                El pago llega directo a ti
              </li>
              <li className="inline-flex items-center gap-1.5">
                <Check aria-hidden="true" className="size-4 text-foreground" />
                English &amp; Español
              </li>
            </ul>
          </div>
          <figure className="mx-auto w-full max-w-[22rem] lg:max-w-[24rem]">
            <div className="-rotate-[1.5deg] overflow-hidden rounded-[10px] border border-[rgb(11_27_51/0.06)] bg-white shadow-[0_2px_6px_rgb(11_27_51/0.06),0_36px_80px_rgb(11_27_51/0.2)]">
              <Image
                src="/assets/invoices/invoice-bold-es.webp"
                alt="Factura de ejemplo en español con la plantilla Bold"
                width={935}
                height={1210}
                sizes="(max-width: 1024px) 88vw, 384px"
                priority
                className="block h-auto w-full"
              />
            </div>
            <figcaption className="mt-4 text-center text-[0.8125rem] text-muted-foreground">
              Factura real de PaidQuick con datos de ejemplo.
            </figcaption>
          </figure>
        </header>

        <FounderStory language="es" />

        <section aria-labelledby="es-beneficios">
          <h2 id="es-beneficios" className="sr-only">
            Lo que incluye gratis
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2">
            {benefits.map((benefit) => (
              <li
                key={benefit.title}
                className="rounded-[20px] border bg-card p-6 shadow-[var(--pq-shadow-sm)]"
              >
                <h3 className="text-[1.0625rem] font-semibold tracking-tight text-foreground">
                  {benefit.title}
                </h3>
                <p className="mt-2 text-[0.9375rem] leading-6 text-muted-foreground">
                  {benefit.body}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <section
          aria-labelledby="es-video"
          className="grid items-center gap-8 rounded-[20px] border bg-card p-6 shadow-[var(--pq-shadow-sm)] sm:p-10 lg:grid-cols-[minmax(0,18rem)_minmax(0,1fr)] lg:gap-12"
        >
          <div className="w-full">
            <HomeDemoVideo defaultLanguage="es" />
          </div>
          <div className="order-first flex flex-col items-start gap-4 lg:order-none">
            <p className="text-[0.8125rem] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
              Míralo en un minuto
            </p>
            <h2
              id="es-video"
              className="font-serif text-3xl font-[450] leading-[1.1] tracking-[-0.02em] text-balance sm:text-4xl"
            >
              Muestra tu trabajo. <span className="text-primary">Lleva el control del dinero.</span>
            </h2>
            <p className="max-w-[60ch] text-[0.9375rem] leading-7 text-muted-foreground sm:text-base">
              Un trabajo de pintura de ejemplo para Rivera Painting Co. Haz una factura profesional
              gratis en tu teléfono, sin registrarte, y pon tu Venmo, Cash App, PayPal o Zelle. Con
              Pro, manda una cotización que pide un depósito de $600: María te paga directo por
              Venmo, te avisa con “Ya pagué” y tú lo confirmas cuando llega el dinero. PaidQuick te
              muestra los $1,250 que faltan y puede mandar los recordatorios por ti. Con un toque,
              las etiquetas de la factura cambian a inglés; tus descripciones se quedan tal como las
              escribiste.
            </p>
            <p className="text-[0.8125rem] text-muted-foreground">
              Cliente y montos de ejemplo. Gratis: facturas, PDF, datos de pago y etiquetas en
              español o inglés. Pro: cotizaciones, depósitos, avisos de pago y recordatorios
              automáticos (prueba gratis de 7 días, sin tarjeta; luego $5 al mes o $39 al año).
              PaidQuick nunca toca tu dinero.
            </p>
          </div>
        </section>

        <section
          aria-labelledby="es-pro"
          className="flex flex-col gap-6 rounded-[20px] border border-foreground bg-card p-6 shadow-[0_0_0_1px_var(--foreground),var(--pq-shadow-lg)] sm:p-10"
        >
          <div>
            <span className="inline-flex rounded-full border border-[var(--pq-gold-line)] bg-[var(--pq-gold-soft)] px-2 py-0.5 text-[0.6875rem] font-bold uppercase tracking-[0.08em] text-[var(--pq-gold)]">
              Pro
            </span>
            <h2
              id="es-pro"
              className="mt-4 font-serif text-3xl font-[450] leading-[1.1] tracking-[-0.02em] text-balance sm:text-4xl"
            >
              PaidQuick Pro: <span className="text-primary">$5 al mes</span> o $39 al año
            </h2>
            <p className="mt-3 max-w-[60ch] text-[0.9375rem] leading-7 text-muted-foreground sm:text-base">
              Prueba Pro gratis 7 días, sin tarjeta. El plan anual se paga una sola vez y no se
              renueva solo.
            </p>
          </div>
          <ul className="grid gap-3 border-t pt-5 text-[0.9375rem] leading-6 text-foreground sm:grid-cols-2 sm:text-base">
            {proFeatures.map((feature) => (
              <li key={feature} className="flex items-start gap-3">
                <Check aria-hidden="true" className="mt-1 size-4 shrink-0 text-primary" />
                {feature}
              </li>
            ))}
          </ul>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <Button asChild size="lg" className={primaryButton}>
              <Link href="/signup?plan=monthly&lang=es">Prueba Pro gratis 7 días</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className={secondaryButton}>
              <Link href="/invoice?lang=es">Hacer una factura gratis</Link>
            </Button>
          </div>
        </section>

        <section
          aria-labelledby="es-plantillas"
          className="flex flex-col gap-4 rounded-[20px] border bg-card p-6 shadow-[var(--pq-shadow-sm)] sm:flex-row sm:items-center sm:justify-between sm:p-8"
        >
          <div>
            <h2
              id="es-plantillas"
              className="font-serif text-2xl font-[450] leading-[1.15] tracking-[-0.02em] text-balance sm:text-3xl"
            >
              Plantillas de factura y cotización para tu oficio
            </h2>
            <p className="mt-2 max-w-[60ch] text-[0.9375rem] leading-6 text-muted-foreground">
              Ejemplos en español para jardinería, limpieza, pintura, plomería, techos y más, con
              artículos de muestra que puedes adaptar.
            </p>
          </div>
          <Button asChild size="lg" variant="outline" className={secondaryButton}>
            <Link href="/es/plantillas">
              Ver plantillas
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </section>

        <section
          aria-labelledby="es-refiere"
          className="flex flex-col gap-4 rounded-[20px] border-2 border-primary bg-card p-6 shadow-[var(--pq-shadow-sm)] sm:flex-row sm:items-center sm:justify-between sm:p-8"
        >
          <div>
            <h2
              id="es-refiere"
              className="font-serif text-2xl font-[450] leading-[1.15] tracking-[-0.02em] text-balance sm:text-3xl"
            >
              Refiere y gana: $2 al mes por cada contratista que traigas
            </h2>
            <p className="mt-2 max-w-[60ch] text-[0.9375rem] leading-6 text-muted-foreground">
              Comparte tu enlace con nuestros reels listos para publicar. Tu amigo recibe 14 días de
              Pro gratis y tú ganas cada mes que se quede.
            </p>
          </div>
          <Button asChild size="lg" className="h-12 rounded-full px-6 text-base font-semibold">
            <Link href="/es/refiere">
              Saca tu enlace
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </section>

        <p className="text-sm text-muted-foreground">
          <UiLanguageLink
            language="en"
            href="/"
            className="inline-flex min-h-11 items-center font-semibold text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
          >
            English version
          </UiLanguageLink>
        </p>
      </div>
    </main>
  );
}
