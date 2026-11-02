// @polsia:user-owned — PaidQuick Pro purchase screen for the phone apps. Prices, renewal and
// cancellation terms come from Apple / Google Play (via RevenueCat), as the stores require.
'use client';

import { Check } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { apiFetch } from '@/lib/api-client';
import { useSession } from '@/lib/auth-client';
import { nativeAppPlatform } from '@/lib/business/native-app';
import { formatProDate } from '@/lib/business/pro';
import {
  loadStorePackages,
  purchaseStorePackage,
  restoreStorePurchases,
  type StorePackage,
  storePurchasesAvailable,
  storeSubscriptionSettingsUrl,
} from '@/lib/business/store-purchase';
import { type ProAccess, proStatusResponseSchema } from '@/lib/contracts/pro';

const COPY = {
  en: {
    title: 'PaidQuick Pro',
    lead: 'Everything you need to send estimates, collect deposits and get paid faster.',
    features: [
      'All 5 invoice templates, your logo and colors',
      'Estimates with client approval and deposits',
      'Invoice links with Pay buttons for Venmo, Cash App, PayPal and Zelle',
      'Automatic payment reminders',
      'Job photos and attachments, recurring invoices, payment tracking',
    ],
    monthly: 'Monthly',
    annual: 'Yearly',
    perMonth: 'per month',
    perYear: 'per year',
    subscribe: 'Subscribe',
    buying: 'Opening…',
    restore: 'Restore purchases',
    restoring: 'Restoring…',
    restoredNone: 'No active Pro purchase was found for this Apple ID / Google account.',
    active: 'Pro is active',
    renews: (date: string) => `Renews or ends on ${date}.`,
    manage: 'Manage subscription',
    open: 'Open my dashboard',
    trialActive: (date: string) =>
      `Your free trial runs through ${date}. Subscribe any time to keep Pro after it ends.`,
    pending:
      'Thanks! Your purchase is being confirmed. Pro will turn on in a minute; pull down to refresh.',
    error: 'Something went wrong. You were not charged. Please try again.',
    loading: 'Loading prices…',
    unavailable:
      'Subscriptions are not available in this version of the app yet. Please update PaidQuick from the store.',
    signIn: 'Log in to subscribe',
    termsIos:
      'Payment is charged to your Apple ID. The subscription renews automatically at the same price unless you cancel at least 24 hours before the end of the current period. Manage or cancel any time in your Apple ID settings.',
    termsAndroid:
      'Payment is charged to your Google Play account. The subscription renews automatically at the same price unless you cancel before the end of the current period. Manage or cancel any time in Google Play subscriptions.',
    terms: 'Terms of Use',
    privacy: 'Privacy Policy',
    other: 'Español',
  },
  es: {
    title: 'PaidQuick Pro',
    lead: 'Todo lo que necesitas para enviar cotizaciones, cobrar depósitos y que te paguen más rápido.',
    features: [
      'Las 5 plantillas de factura, tu logo y tus colores',
      'Cotizaciones con aprobación del cliente y depósitos',
      'Enlaces de factura con botones de pago para Venmo, Cash App, PayPal y Zelle',
      'Recordatorios de pago automáticos',
      'Fotos del trabajo y archivos, facturas recurrentes, control de pagos',
    ],
    monthly: 'Mensual',
    annual: 'Anual',
    perMonth: 'al mes',
    perYear: 'al año',
    subscribe: 'Suscribirme',
    buying: 'Abriendo…',
    restore: 'Restaurar compras',
    restoring: 'Restaurando…',
    restoredNone: 'No encontramos una compra de Pro activa en este Apple ID / cuenta de Google.',
    active: 'Pro está activo',
    renews: (date: string) => `Se renueva o termina el ${date}.`,
    manage: 'Administrar suscripción',
    open: 'Abrir mi panel',
    trialActive: (date: string) =>
      `Tu prueba gratis dura hasta el ${date}. Suscríbete cuando quieras para seguir con Pro.`,
    pending:
      '¡Gracias! Estamos confirmando tu compra. Pro se activará en un minuto; desliza hacia abajo para actualizar.',
    error: 'Algo salió mal. No se hizo ningún cobro. Inténtalo de nuevo.',
    loading: 'Cargando precios…',
    unavailable:
      'Las suscripciones todavía no están disponibles en esta versión de la app. Actualiza PaidQuick desde la tienda.',
    signIn: 'Inicia sesión para suscribirte',
    termsIos:
      'El pago se cobra a tu Apple ID. La suscripción se renueva automáticamente al mismo precio a menos que la canceles al menos 24 horas antes del final del periodo. Adminístrala o cancélala cuando quieras en la configuración de tu Apple ID.',
    termsAndroid:
      'El pago se cobra a tu cuenta de Google Play. La suscripción se renueva automáticamente al mismo precio a menos que la canceles antes del final del periodo. Adminístrala o cancélala cuando quieras en Suscripciones de Google Play.',
    terms: 'Términos de uso',
    privacy: 'Política de privacidad',
    other: 'English',
  },
} as const;

type Packages = { monthly: StorePackage | null; annual: StorePackage | null };

export function StorePaywall() {
  const { data: session, isPending } = useSession();
  const userId = session?.user?.id ?? null;
  const [language, setLanguage] = useState<'en' | 'es'>('en');
  const [packages, setPackages] = useState<Packages | null>(null);
  const [access, setAccess] = useState<ProAccess | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const platform = nativeAppPlatform();
  const t = COPY[language];

  useEffect(() => {
    if (navigator.language.toLowerCase().startsWith('es')) setLanguage('es');
  }, []);

  const load = useCallback(async () => {
    if (!userId) return;
    setMessage(null);
    apiFetch('/api/pro/status', { schema: proStatusResponseSchema })
      .then(setAccess)
      .catch(() => setAccess(null));
    if (!storePurchasesAvailable()) {
      setUnavailable(true);
      return;
    }
    try {
      setPackages(await loadStorePackages(userId));
    } catch {
      setUnavailable(true);
    }
  }, [userId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function buy(aPackage: StorePackage) {
    if (!userId) return;
    setBusy(aPackage.identifier);
    setMessage(null);
    try {
      const result = await purchaseStorePackage(userId, aPackage);
      if (result === 'active') {
        window.location.assign('/dashboard?pro=welcome');
        return;
      }
      if (result === 'pending') setMessage(t.pending);
    } catch {
      setMessage(t.error);
    }
    setBusy(null);
  }

  async function restore() {
    if (!userId) return;
    setBusy('restore');
    setMessage(null);
    try {
      if (await restoreStorePurchases(userId)) {
        window.location.assign('/dashboard');
        return;
      }
      setMessage(t.restoredNone);
    } catch {
      setMessage(t.error);
    }
    setBusy(null);
  }

  const storePlan =
    access?.plan?.endsWith('App Store') === true
      ? 'app_store'
      : access?.plan?.endsWith('Google Play') === true
        ? 'play_store'
        : null;
  const paying = access?.active === true && access.plan !== 'trial';
  const trialEnds =
    access?.active && access.plan === 'trial' ? formatProDate(access.trialEndsAt) : null;

  function planCard(kind: 'monthly' | 'annual', aPackage: StorePackage | null) {
    if (!aPackage) return null;
    return (
      <article className="grid gap-3 rounded-2xl border border-border bg-card p-5">
        <p className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          {kind === 'monthly' ? t.monthly : t.annual}
        </p>
        <p className="text-3xl font-semibold">
          {aPackage.product.priceString}{' '}
          <span className="text-base font-normal text-muted-foreground">
            {kind === 'monthly' ? t.perMonth : t.perYear}
          </span>
        </p>
        <Button
          type="button"
          size="lg"
          className="h-12 rounded-full"
          disabled={busy !== null}
          onClick={() => void buy(aPackage)}
        >
          {busy === aPackage.identifier ? t.buying : t.subscribe}
        </Button>
      </article>
    );
  }

  return (
    <main
      className="mx-auto flex min-h-dvh max-w-lg flex-col gap-6 bg-background px-6 text-foreground"
      style={{
        paddingTop: 'max(1.5rem, env(safe-area-inset-top))',
        paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))',
      }}
    >
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2 text-lg font-semibold">
          <Image src="/icon.svg" alt="" width={32} height={32} />
          {t.title}
        </span>
        <button
          type="button"
          className="rounded-full px-3 py-2 text-sm font-medium text-muted-foreground underline underline-offset-4"
          onClick={() => setLanguage(language === 'en' ? 'es' : 'en')}
        >
          {t.other}
        </button>
      </div>

      <p className="text-lg leading-7 text-muted-foreground">{t.lead}</p>
      <ul className="grid gap-2">
        {t.features.map((feature) => (
          <li key={feature} className="flex gap-2">
            <Check aria-hidden="true" className="mt-1 size-4 shrink-0 text-primary" />
            <span>{feature}</span>
          </li>
        ))}
      </ul>

      {message ? (
        <p role="status" className="rounded-xl bg-muted p-3 text-sm">
          {message}
        </p>
      ) : null}

      {isPending ? null : !userId ? (
        <Button asChild size="lg" className="h-12 rounded-full">
          <Link href="/login?callbackURL=%2Fapp%2Fpro">{t.signIn}</Link>
        </Button>
      ) : paying ? (
        <section className="grid gap-3 rounded-2xl border border-border bg-card p-5">
          <strong className="text-xl">{t.active}</strong>
          {access?.currentPeriodEnd ? (
            <p className="text-muted-foreground">
              {t.renews(formatProDate(access.currentPeriodEnd) ?? '')}
            </p>
          ) : null}
          <Button asChild size="lg" className="h-12 rounded-full">
            <Link href="/dashboard">{t.open}</Link>
          </Button>
          {storePlan ? (
            <Button asChild size="lg" variant="outline" className="h-12 rounded-full">
              <a href={storeSubscriptionSettingsUrl(storePlan)}>{t.manage}</a>
            </Button>
          ) : null}
        </section>
      ) : unavailable ? (
        <p className="rounded-xl bg-muted p-3 text-sm">{t.unavailable}</p>
      ) : !packages ? (
        <p className="text-sm text-muted-foreground">{t.loading}</p>
      ) : (
        <>
          {trialEnds ? (
            <p className="text-sm text-muted-foreground">{t.trialActive(trialEnds)}</p>
          ) : null}
          <div className="grid gap-3">
            {planCard('monthly', packages.monthly)}
            {planCard('annual', packages.annual)}
          </div>
        </>
      )}

      {userId && !paying ? (
        <button
          type="button"
          className="py-2 text-center text-base font-medium text-primary underline underline-offset-4"
          disabled={busy !== null}
          onClick={() => void restore()}
        >
          {busy === 'restore' ? t.restoring : t.restore}
        </button>
      ) : null}

      <footer className="mt-auto grid gap-2 text-xs leading-5 text-muted-foreground">
        <p>{platform === 'android' ? t.termsAndroid : t.termsIos}</p>
        <p className="flex gap-4">
          <Link href="/terms" className="underline underline-offset-4">
            {t.terms}
          </Link>
          <Link href="/privacy" className="underline underline-offset-4">
            {t.privacy}
          </Link>
        </p>
      </footer>
    </main>
  );
}
