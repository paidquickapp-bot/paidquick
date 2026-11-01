// @polsia:user-owned — Spanish public "Refiere y gana" page (twin of /refer). Signed-in users go
// straight to their Refer & Earn dashboard; everyone else sees how it works in Spanish.
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { DocumentLang } from '@/components/custom/document-lang';
import { RememberUiLanguage } from '@/components/custom/ui-language';
import { PRO_MONTHLY_PRICE_USD, PRO_YEARLY_PRICE_USD } from '@/lib/business/pro';
import {
  formatReferralUsd,
  REFERRAL_HOLD_DAYS,
  REFERRAL_MIN_PAYOUT_CENTS,
  REFERRAL_MONTHLY_REWARD_CENTS,
  REFERRAL_YEARLY_REWARD_CENTS,
  REFERRED_TRIAL_DAYS,
} from '@/lib/business/referrals-rules';
import { SOCIAL_KIT_ITEMS } from '@/lib/business/social-kit';
import { getSessionUser } from '@/lib/require-auth';
import { seoMetadata } from '@/lib/seo';

export const metadata: Metadata = seoMetadata({
  title: 'Refiere y gana | PaidQuick',
  description: `Gana ${formatReferralUsd(REFERRAL_MONTHLY_REWARD_CENTS)} cada mes por cada contratista que traigas a PaidQuick Pro.`,
  path: '/es/refiere',
  locale: 'es_US',
  alternateLocale: ['en_US'],
  languages: { 'en-US': '/refer', 'es-US': '/es/refiere', 'x-default': '/refer' },
});

export const dynamic = 'force-dynamic';

const NEXT = encodeURIComponent('/dashboard/refer');
const monthly = formatReferralUsd(REFERRAL_MONTHLY_REWARD_CENTS);
const yearly = formatReferralUsd(REFERRAL_YEARLY_REWARD_CENTS);
const minimum = formatReferralUsd(REFERRAL_MIN_PAYOUT_CENTS);
const monthlyRewardUsd = REFERRAL_MONTHLY_REWARD_CENTS / 100;

const steps = [
  {
    title: 'Saca tu enlace',
    body: 'Inicia sesión (o crea una cuenta gratis) y copia tu enlace personal en Refiere y gana.',
  },
  {
    title: 'Compártelo',
    body: 'Publica nuestros reels e imágenes listos en Instagram, TikTok o Facebook, o manda tu enlace por mensaje o WhatsApp.',
  },
  {
    title: 'Cobra',
    body: `Ganas ${monthly} cada mes que sigan en Pro de $${PRO_MONTHLY_PRICE_USD} al mes, o ${yearly} por cada plan anual de $${PRO_YEARLY_PRICE_USD}.`,
  },
];

const examples = [10, 50, 100];

const kitReels = SOCIAL_KIT_ITEMS.filter((item) => item.kind === 'reel').length;
const kitPosts = SOCIAL_KIT_ITEMS.filter((item) => item.kind === 'post').length;

const kitPreview = [
  {
    src: '/social-kit/reel-2-es-preview.jpg',
    alt: 'Reel: Cómo facturo desde mi camioneta en 60 segundos',
    reel: true,
  },
  { src: '/social-kit/post-3-es.jpg', alt: 'Imagen: PaidQuick Pro por $5 al mes', reel: false },
  { src: '/social-kit/reel-1-es.jpg', alt: 'Reel: ¿Todavía esperando ese pago?', reel: true },
];

const kitSteps = [
  'Toca Copiar texto. Tu enlace ya va incluido.',
  'Toca Descargar, o Compartir en tu teléfono.',
  'Publícalo y pega el texto. Listo.',
];

const usd = (value: number) => `$${value.toLocaleString('en-US')}`;

export default async function SpanishReferPage() {
  const user = await getSessionUser().catch(() => null);
  if (user) redirect('/dashboard/refer');

  return (
    <main lang="es" className="min-h-screen bg-background">
      <DocumentLang lang="es" />
      <RememberUiLanguage language="es" />
      <article className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:py-20">
        <header>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-primary">
              PaidQuick Refiere y gana
            </p>
            <Link
              href="/refer"
              hrefLang="en"
              lang="en"
              className="text-sm font-semibold text-primary underline-offset-4 hover:underline"
            >
              English
            </Link>
          </div>
          <h1 className="font-display text-4xl leading-tight tracking-tight text-foreground sm:text-5xl">
            Gana {monthly} cada mes por cada contratista que traigas a PaidQuick
          </h1>
          <p className="mt-5 text-lg leading-8 text-muted-foreground">
            Más {yearly} por cada plan anual. Tu amigo recibe {REFERRED_TRIAL_DAYS} días de Pro
            gratis en lugar de 7, sin tarjeta.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href={`/login?next=${NEXT}&lang=es`}
              className="inline-flex min-h-12 items-center justify-center rounded-xl bg-primary px-6 text-base font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
            >
              Inicia sesión para sacar tu enlace
            </Link>
            <Link
              href={`/signup?next=${NEXT}&lang=es`}
              className="inline-flex min-h-12 items-center justify-center rounded-xl border border-border bg-card px-6 text-base font-semibold text-foreground transition-colors hover:bg-accent"
            >
              Crea una cuenta gratis
            </Link>
          </div>
          <p className="mt-3 text-sm text-muted-foreground">
            Unirte es gratis. Las cuentas gratis y Pro tienen enlace de referidos.
          </p>
        </header>

        <section className="mt-14" aria-labelledby="refiere-como">
          <h2 id="refiere-como" className="font-display text-2xl text-foreground">
            Cómo funciona
          </h2>
          <ol className="mt-6 grid gap-4 sm:grid-cols-3">
            {steps.map((step, index) => (
              <li key={step.title} className="rounded-2xl border border-border bg-card p-5">
                <span className="text-sm font-bold text-primary">0{index + 1}</span>
                <p className="mt-2 font-semibold text-foreground">{step.title}</p>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-14" aria-labelledby="refiere-kit">
          <h2 id="refiere-kit" className="font-display text-2xl text-foreground">
            Reels e imágenes listos para publicar
          </h2>
          <p className="mt-3 leading-7 text-muted-foreground">
            No tienes que crear nada. En Refiere y gana tienes {kitReels} reels cortos con voz y
            música, y {kitPosts} imágenes para Instagram, TikTok, Facebook y WhatsApp, en español e
            inglés. Cada texto ya incluye tu enlace personal.
          </p>
          <div className="mt-6 grid grid-cols-3 gap-3 sm:gap-4">
            {kitPreview.map((item) => (
              <div
                key={item.src}
                className={`overflow-hidden rounded-xl border border-border bg-card ${item.reel ? 'aspect-[9/16]' : 'aspect-square self-start'}`}
              >
                {/* biome-ignore lint/performance/noImgElement: static preview of a kit image. */}
                <img
                  src={item.src}
                  alt={item.alt}
                  loading="lazy"
                  className="size-full object-cover"
                />
              </div>
            ))}
          </div>
          <ol className="mt-6 grid gap-3 sm:grid-cols-3">
            {kitSteps.map((step, index) => (
              <li key={step} className="flex gap-3 rounded-xl bg-muted p-4 text-sm leading-6">
                <span className="font-bold text-primary">{index + 1}</span>
                <span className="text-foreground">{step}</span>
              </li>
            ))}
          </ol>
          <p className="mt-4 text-sm text-muted-foreground">
            Los textos incluyen “Gano una recompensa / #publicidad”, como piden las reglas del
            programa.
          </p>
        </section>

        <section className="mt-14" aria-labelledby="refiere-ejemplos">
          <h2 id="refiere-ejemplos" className="font-display text-2xl text-foreground">
            Lo que puede sumar
          </h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {examples.map((count) => (
              <div key={count} className="rounded-2xl border border-border bg-card p-5">
                <p className="text-sm text-muted-foreground">{count} amigos en Pro mensual</p>
                <p className="mt-1 text-2xl font-semibold text-foreground">
                  {usd(count * monthlyRewardUsd)} al mes
                </p>
                <p className="text-sm text-muted-foreground">
                  {usd(count * monthlyRewardUsd * 12)} al año
                </p>
              </div>
            ))}
          </div>
          <p className="mt-4 text-sm leading-6 text-muted-foreground">
            Solo son ejemplos, no una promesa de ingresos. Ganas solo cuando las personas que
            refieres pagan Pro, y solo mientras se queden.
          </p>
        </section>

        <section className="mt-14" aria-labelledby="refiere-reglas">
          <h2 id="refiere-reglas" className="font-display text-2xl text-foreground">
            Las reglas, en corto
          </h2>
          <ul className="mt-4 list-disc space-y-2 pl-5 leading-7 text-muted-foreground">
            <li>Ganas solo por las personas que refieres directamente, nunca por sus referidos.</li>
            <li>
              Las ganancias se retienen {REFERRAL_HOLD_DAYS} días y se cancelan si el pago se
              reembolsa o se disputa.
            </li>
            <li>
              Se paga el día 1 de cada mes cuando llegas a {minimum}, en efectivo por Stripe o como
              crédito de Pro.
            </li>
            <li>No se permiten autorreferidos ni cuentas falsas.</li>
          </ul>
          <p className="mt-6 text-sm text-muted-foreground">
            <Link
              className="font-semibold text-primary underline-offset-4 hover:underline"
              href="/referral-terms"
              hrefLang="en"
            >
              Lee los términos completos del programa (en inglés)
            </Link>
          </p>
        </section>
      </article>
    </main>
  );
}
