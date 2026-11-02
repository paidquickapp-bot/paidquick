// @polsia:user-owned — the phone app's first screen: signed-in users go straight to their
// dashboard; everyone else picks a free invoice, log in, or a new account.
'use client';

import { ArrowRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { useSession } from '@/lib/auth-client';

const COPY = {
  en: {
    title: 'Invoices that look as good as your work.',
    lead: 'Send an invoice from your phone. Clients pay you directly with Venmo, Cash App, PayPal or Zelle.',
    free: 'Make a free invoice',
    login: 'Log in',
    signup: 'Create a free account',
    note: 'No signup needed for a free invoice.',
    other: 'Español',
  },
  es: {
    title: 'Facturas que se ven tan bien como tu trabajo.',
    lead: 'Envía una factura desde tu teléfono. Tus clientes te pagan directo con Venmo, Cash App, PayPal o Zelle.',
    free: 'Hacer una factura gratis',
    login: 'Iniciar sesión',
    signup: 'Crear una cuenta gratis',
    note: 'No necesitas cuenta para una factura gratis.',
    other: 'English',
  },
} as const;

export function AppStart() {
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const [language, setLanguage] = useState<'en' | 'es'>('en');
  const t = COPY[language];

  useEffect(() => {
    if (typeof navigator !== 'undefined' && navigator.language.toLowerCase().startsWith('es')) {
      setLanguage('es');
    }
  }, []);

  useEffect(() => {
    if (session?.user) router.replace('/dashboard');
  }, [router, session?.user]);

  if (isPending || session?.user) {
    return (
      <main className="grid min-h-dvh place-items-center bg-background">
        <Image src="/icon.svg" alt="PaidQuick" width={64} height={64} priority />
      </main>
    );
  }

  return (
    <main
      className="flex min-h-dvh flex-col bg-background px-6 text-foreground"
      style={{
        paddingTop: 'max(2rem, env(safe-area-inset-top))',
        paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))',
      }}
    >
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2 text-lg font-semibold">
          <Image src="/icon.svg" alt="" width={32} height={32} />
          PaidQuick
        </span>
        <button
          type="button"
          className="rounded-full px-3 py-2 text-sm font-medium text-muted-foreground underline underline-offset-4"
          onClick={() => setLanguage(language === 'en' ? 'es' : 'en')}
        >
          {t.other}
        </button>
      </div>

      <div className="flex flex-1 flex-col justify-center gap-5 py-10">
        <h1 className="font-display text-4xl leading-tight tracking-tight">{t.title}</h1>
        <p className="text-lg leading-7 text-muted-foreground">{t.lead}</p>
      </div>

      <div className="grid gap-3">
        <Button asChild size="lg" className="h-14 rounded-full text-base">
          <Link href={language === 'es' ? '/invoice?lang=es' : '/invoice'}>
            {t.free}
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </Button>
        <Button asChild size="lg" variant="outline" className="h-14 rounded-full text-base">
          <Link href="/login?callbackURL=%2Fdashboard">{t.login}</Link>
        </Button>
        <Link
          href="/signup"
          className="py-2 text-center text-base font-medium text-primary underline underline-offset-4"
        >
          {t.signup}
        </Link>
        <p className="text-center text-sm text-muted-foreground">{t.note}</p>
      </div>
    </main>
  );
}
