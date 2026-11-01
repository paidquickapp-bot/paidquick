// @polsia:user-owned — shared layout for the "<trade> invoice app" pages (/for/* and /es/para/*).
import { Check } from 'lucide-react';
import Link from 'next/link';
import { BreadcrumbJsonLd, JsonLd } from '@/components/custom/seo/structured-data';
import { Button } from '@/components/ui/button';
import type { TradeLandingPage } from '@/lib/business/trade-landing-pages';

export type TradeLandingLanguage = 'en' | 'es';

type TradeLink = { slug: string; trade: string; href: string };

const copy = {
  en: {
    eyebrow: 'PaidQuick for your trade',
    invoiceHref: '/invoice',
    makeInvoice: 'Make a free invoice',
    freeFacts: ['Unlimited invoices', 'Instant PDF', 'No signup'],
    templateCta: (label: string) => `Start from the ${label.toLowerCase()}`,
    situationsEyebrow: 'Billing the way this work happens',
    situationsTitle: (trade: string) => `What a ${trade.toLowerCase()} invoice needs to handle`,
    lineItemsEyebrow: 'Typical line items',
    lineItemsTitle: 'Line items you can copy and adjust',
    paymentEyebrow: 'Get paid',
    paymentTitle: 'Getting paid by Venmo, Cash App or Zelle',
    paymentSteps: [
      'Add the payment apps you accept in the free invoice tool. They print on the PDF with your handle, phone or email.',
      'Send the PDF by text or email as soon as the work is done, with a real due date.',
      'Check that the money arrived in your own payment app before you mark the job paid. A screenshot is not a payment.',
    ],
    paymentFee:
      'PaidQuick never holds your money and adds no fees. Each payment app has its own terms and limits.',
    paymentGuide: 'Read the full payment apps guide',
    paymentGuideHref: '/blog/get-paid-with-zelle-venmo-cash-app',
    proEyebrow: 'PaidQuick Pro',
    proTitle: 'When you want PaidQuick to do the follow-up',
    proCta: 'Start the 7-day free trial',
    proNoCard: 'No card needed for the trial.',
    faqEyebrow: 'Questions',
    faqTitle: (trade: string) => `${trade} invoicing FAQ`,
    moreTitle: 'Helpful next reads',
    otherTradesTitle: 'Invoice apps for other trades',
    allTrades: 'See all trades',
    hubHref: '/for',
    twinLabel: 'Leer en español',
    twinLang: 'es',
    home: 'Home',
    hubName: 'Invoice apps by trade',
  },
  es: {
    eyebrow: 'PaidQuick para tu oficio',
    invoiceHref: '/invoice?lang=es',
    makeInvoice: 'Hacer mi factura gratis',
    freeFacts: ['Facturas sin límite', 'PDF al instante', 'Sin registrarte'],
    templateCta: (label: string) => `Empieza con la ${label.toLowerCase()}`,
    situationsEyebrow: 'Cobra como se hace este trabajo',
    situationsTitle: (trade: string) => `Lo que debe resolver tu factura de ${trade.toLowerCase()}`,
    lineItemsEyebrow: 'Conceptos típicos',
    lineItemsTitle: 'Líneas que puedes copiar y ajustar',
    paymentEyebrow: 'Cobra',
    paymentTitle: 'Cómo cobrar por Venmo, Cash App o Zelle',
    paymentSteps: [
      'Agrega las apps de pago que aceptas en la herramienta gratis. Salen impresas en el PDF con tu usuario, teléfono o correo.',
      'Manda el PDF por mensaje o correo en cuanto termines el trabajo, con una fecha de pago real.',
      'Revisa que el dinero llegó a tu propia app antes de marcar el trabajo como pagado. Una captura de pantalla no es un pago.',
    ],
    paymentFee:
      'PaidQuick nunca toca tu dinero ni agrega cargos. Cada app de pagos tiene sus propias condiciones y límites.',
    paymentGuide: '',
    paymentGuideHref: '',
    proEyebrow: 'PaidQuick Pro',
    proTitle: 'Cuando quieres que PaidQuick haga el seguimiento',
    proCta: 'Empezar la prueba gratis de 7 días',
    proNoCard: 'No necesitas tarjeta para la prueba.',
    faqEyebrow: 'Preguntas',
    faqTitle: (trade: string) => `Preguntas sobre facturas de ${trade.toLowerCase()}`,
    moreTitle: 'También te puede servir',
    otherTradesTitle: 'Apps de facturas para otros oficios',
    allTrades: 'Ver todos los oficios',
    hubHref: '/es/para',
    twinLabel: 'Read in English',
    twinLang: 'en',
    home: 'PaidQuick en español',
    hubName: 'Facturas por oficio',
  },
} as const;

const linkClass =
  'font-semibold text-primary underline decoration-primary/30 underline-offset-4 transition-colors hover:text-primary/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2';

export function TradeLanding({
  page,
  language,
  path,
  twinPath,
  otherTrades,
  pricingSummary,
}: {
  page: TradeLandingPage;
  language: TradeLandingLanguage;
  path: string;
  twinPath: string;
  otherTrades: TradeLink[];
  pricingSummary: string;
}) {
  const t = copy[language];
  const homePath = language === 'es' ? '/es' : '/';

  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: t.home, path: homePath },
          { name: t.hubName, path: t.hubHref },
          { name: page.h1, path },
        ]}
      />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: page.faq.map((item) => ({
            '@type': 'Question',
            name: item.question,
            acceptedAnswer: { '@type': 'Answer', text: item.answer },
          })),
        }}
      />

      <section className="border-b border-border bg-secondary/45">
        <div className="mx-auto max-w-5xl px-4 py-12 sm:px-8 sm:py-20">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">{t.eyebrow}</p>
            <a
              href={twinPath}
              hrefLang={t.twinLang}
              lang={t.twinLang}
              className={`text-sm ${linkClass}`}
            >
              {t.twinLabel}
            </a>
          </div>
          <h1 className="mt-5 font-display text-[2.25rem] leading-[1.06] tracking-tight text-balance break-words sm:text-6xl">
            {page.h1}
          </h1>
          <div className="mt-6 max-w-3xl space-y-4 text-lg leading-8 text-muted-foreground">
            {page.intro.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
          <ul className="mt-6 flex flex-wrap gap-2 text-sm font-semibold">
            {t.freeFacts.map((fact) => (
              <li
                key={fact}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5"
              >
                <Check aria-hidden="true" className="size-4 text-primary" />
                {fact}
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Button asChild size="lg" className="h-12 rounded-full px-6 text-base font-semibold">
              <Link href={t.invoiceHref}>{t.makeInvoice}</Link>
            </Button>
            {page.template ? (
              <Button
                asChild
                size="lg"
                variant="outline"
                className="h-12 rounded-full px-6 text-base font-semibold"
              >
                <Link href={page.template.href}>{t.templateCta(page.template.label)}</Link>
              </Button>
            ) : null}
          </div>
        </div>
      </section>

      <article className="mx-auto max-w-5xl px-4 py-12 sm:px-8 sm:py-20">
        <section aria-labelledby="situations">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
            {t.situationsEyebrow}
          </p>
          <h2 id="situations" className="mt-3 font-display text-3xl tracking-tight sm:text-4xl">
            {t.situationsTitle(page.trade)}
          </h2>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {page.situations.map((item) => (
              <div
                key={item.title}
                className="rounded-3xl border border-border bg-card p-6 shadow-sm"
              >
                <h3 className="text-lg font-semibold text-card-foreground">{item.title}</h3>
                <p className="mt-2 text-base leading-7 text-muted-foreground">{item.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-14" aria-labelledby="line-items">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
            {t.lineItemsEyebrow}
          </p>
          <h2 id="line-items" className="mt-3 font-display text-3xl tracking-tight sm:text-4xl">
            {t.lineItemsTitle}
          </h2>
          <p className="mt-4 max-w-3xl text-sm leading-6 text-muted-foreground">
            {page.lineItemsNote}
          </p>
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
          className="mt-14 rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8"
          aria-labelledby="get-paid"
        >
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
            {t.paymentEyebrow}
          </p>
          <h2 id="get-paid" className="mt-3 font-display text-3xl tracking-tight sm:text-4xl">
            {t.paymentTitle}
          </h2>
          <ol className="mt-6 space-y-4">
            {t.paymentSteps.map((step, index) => (
              <li key={step} className="flex gap-4 text-base leading-7">
                <span
                  aria-hidden="true"
                  className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground"
                >
                  {index + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
          <p className="mt-6 rounded-2xl bg-secondary/55 p-4 text-base leading-7">
            {page.paymentTip}
          </p>
          <p className="mt-4 text-sm leading-6 text-muted-foreground">{t.paymentFee}</p>
          {t.paymentGuideHref ? (
            <Link href={t.paymentGuideHref} className={`mt-4 inline-flex text-sm ${linkClass}`}>
              {t.paymentGuide}
            </Link>
          ) : null}
        </section>

        <section
          className="mt-14 rounded-3xl bg-primary p-6 text-primary-foreground sm:p-8"
          aria-labelledby="pro"
        >
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary-foreground/75">
            {t.proEyebrow}
          </p>
          <h2 id="pro" className="mt-3 font-display text-3xl tracking-tight sm:text-4xl">
            {t.proTitle}
          </h2>
          <p className="mt-4 max-w-3xl leading-8 text-primary-foreground/90">{page.proIntro}</p>
          <ul className="mt-5 grid gap-3 sm:grid-cols-2">
            {page.proFeatures.map((feature) => (
              <li key={feature} className="flex gap-2 leading-7">
                <Check aria-hidden="true" className="mt-1.5 size-4 shrink-0" />
                <span>{feature}</span>
              </li>
            ))}
          </ul>
          <Link
            href="/signup?plan=monthly"
            className="mt-7 inline-flex rounded-full bg-background px-6 py-3 font-semibold text-foreground transition-colors hover:bg-background/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-primary"
          >
            {t.proCta}
          </Link>
          <p className="mt-3 text-sm text-primary-foreground/85">
            {pricingSummary} {t.proNoCard}
          </p>
        </section>

        <section className="mt-14" aria-labelledby="faq">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
            {t.faqEyebrow}
          </p>
          <h2 id="faq" className="mt-3 font-display text-3xl tracking-tight sm:text-4xl">
            {t.faqTitle(page.trade)}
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

        {page.template || page.more.length > 0 ? (
          <section className="mt-14" aria-labelledby="more">
            <h2 id="more" className="font-display text-2xl tracking-tight sm:text-3xl">
              {t.moreTitle}
            </h2>
            <ul className="mt-4 space-y-2 text-base">
              {[...(page.template ? [page.template] : []), ...page.more].map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className={linkClass}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <section className="mt-14 border-t border-border pt-12" aria-labelledby="other-trades">
          <h2 id="other-trades" className="font-display text-2xl tracking-tight sm:text-3xl">
            {t.otherTradesTitle}
          </h2>
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            {otherTrades.map((trade) => (
              <Link
                key={trade.slug}
                href={trade.href}
                className="rounded-2xl border border-border bg-card p-5 font-semibold text-card-foreground transition-colors hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4"
              >
                {trade.trade}
              </Link>
            ))}
          </div>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Button asChild variant="outline">
              <Link href={t.hubHref}>{t.allTrades}</Link>
            </Button>
            <Button asChild>
              <Link href={t.invoiceHref}>{t.makeInvoice}</Link>
            </Button>
          </div>
        </section>
      </article>
    </>
  );
}
