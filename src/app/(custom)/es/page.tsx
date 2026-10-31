// @polsia:user-owned — Spanish landing page for Spanish-speaking contractors.

import type { Metadata } from 'next';
import Link from 'next/link';
import { DocumentLang } from '@/components/custom/document-lang';
import { Button } from '@/components/ui/button';
import { homeLanguageAlternates, seoMetadata } from '@/lib/seo';

export const metadata: Metadata = seoMetadata({
  title: 'Facturas gratis para contratistas, en inglés o en español | PaidQuick',
  description:
    'Haz una factura gratis sin registrarte y descarga el PDF al instante. Agrega Venmo, Cash App, Zelle o PayPal. Pro: estimados con depósito y recordatorios por $5 al mes o $39 al año.',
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
    title: 'En español o en inglés para tu cliente',
    body: 'Crea la factura en el idioma que tu cliente entienda mejor.',
  },
] as const;

const proFeatures = [
  'Estimados con depósito',
  'Recordatorios de pago automáticos',
  'Tu logo y todas las plantillas',
  'Pagos con tarjeta a través de tu propia cuenta de Stripe',
] as const;

export default function SpanishLandingPage() {
  return (
    <main lang="es" className="relative isolate overflow-x-clip">
      <DocumentLang lang="es" />
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-10 px-4 py-12 sm:gap-12 sm:px-6 sm:py-20">
        <header className="flex flex-col items-start gap-5">
          <p className="rounded-full border border-primary/25 bg-primary/5 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            PaidQuick en español
          </p>
          <h1 className="font-display text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
            Facturas gratis para contratistas — en inglés o en español
          </h1>
          <p className="max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
            Haz una factura profesional en minutos, desde tu teléfono. Sin registrarte y sin
            tarjeta.
          </p>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <Button asChild size="lg" className="w-full sm:w-auto">
              <Link href="/invoice?lang=es">Hacer una factura gratis</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="w-full sm:w-auto">
              <Link href="/signup">Prueba Pro gratis 7 días</Link>
            </Button>
          </div>
        </header>

        <section aria-labelledby="es-beneficios">
          <h2 id="es-beneficios" className="sr-only">
            Lo que incluye gratis
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2">
            {benefits.map((benefit) => (
              <li key={benefit.title} className="rounded-2xl border bg-card p-5 shadow-sm">
                <h3 className="font-semibold text-foreground">{benefit.title}</h3>
                <p className="mt-1.5 text-sm leading-6 text-muted-foreground">{benefit.body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section
          aria-labelledby="es-pro"
          className="flex flex-col gap-5 rounded-2xl border border-primary/20 bg-primary/[0.045] p-6 sm:p-8"
        >
          <div>
            <h2 id="es-pro" className="text-2xl font-semibold tracking-tight">
              PaidQuick Pro: $5 al mes o $39 al año
            </h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground sm:text-base sm:leading-7">
              Prueba Pro gratis 7 días, sin tarjeta. El plan anual se paga una sola vez y no se
              renueva solo.
            </p>
          </div>
          <ul className="list-disc space-y-1.5 pl-5 text-sm leading-6 text-foreground sm:text-base">
            {proFeatures.map((feature) => (
              <li key={feature}>{feature}</li>
            ))}
          </ul>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <Button asChild size="lg" className="w-full sm:w-auto">
              <Link href="/signup">Prueba Pro gratis 7 días</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="w-full sm:w-auto">
              <Link href="/invoice?lang=es">Hacer una factura gratis</Link>
            </Button>
          </div>
        </section>

        <p className="text-sm text-muted-foreground">
          <Link
            href="/"
            hrefLang="en"
            lang="en"
            className="font-semibold text-primary underline-offset-4 hover:underline"
          >
            English version
          </Link>
        </p>
      </div>
    </main>
  );
}
