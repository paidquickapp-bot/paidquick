// @polsia:user-owned — /invoice page copy that follows the UI language switch.
'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useUiCopy, useUiLanguage } from '@/components/custom/ui-language';
import { apiFetch } from '@/lib/api-client';
import { useSession } from '@/lib/auth-client';
import { invoiceUsageResponseSchema } from '@/lib/contracts/invoice-usage';

/** True once a signed-in visitor is confirmed to have active Pro (guests: always false). */
function useActivePro(): boolean {
  const { data: session } = useSession();
  const signedIn = Boolean(session?.user);
  const [activePro, setActivePro] = useState(false);
  useEffect(() => {
    if (!signedIn) {
      setActivePro(false);
      return;
    }
    let mounted = true;
    void apiFetch('/api/invoice-usage', { schema: invoiceUsageResponseSchema })
      .then((usage) => {
        if (mounted) setActivePro(usage.activePro === true);
      })
      .catch(() => {
        if (mounted) setActivePro(false);
      });
    return () => {
      mounted = false;
    };
  }, [signedIn]);
  return activePro;
}

export function InvoicePageIntro() {
  const copy = useUiCopy().invoicePage;
  // Pro members see the Pro editor on this page, so the heading must not say "free".
  const activePro = useActivePro();
  return (
    <section className="invoice-intro" aria-labelledby="invoice-title">
      <p className="invoice-kicker">{activePro ? copy.proKicker : copy.kicker}</p>
      <h1 id="invoice-title">{activePro ? copy.proTitle : copy.title}</h1>
      <p>{activePro ? copy.proBody : copy.body}</p>
    </section>
  );
}

export function InvoicePageTemplatesCta() {
  const { language } = useUiLanguage();
  const copy = useUiCopy().invoicePage;
  return (
    <section
      className="mx-auto max-w-5xl px-5 pb-12 sm:px-8"
      aria-labelledby="trade-invoice-templates"
    >
      <div className="rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8">
        <h2
          id="trade-invoice-templates"
          className="font-display text-2xl tracking-tight sm:text-3xl"
        >
          {copy.templatesHeading}
        </h2>
        <p className="mt-3 max-w-2xl leading-7 text-muted-foreground">{copy.templatesBody}</p>
        <Link
          href={language === 'es' ? '/es/plantillas' : '/invoice-templates'}
          className="mt-5 inline-flex font-semibold text-primary underline-offset-4 hover:underline"
        >
          {copy.templatesLink}
        </Link>
      </div>
    </section>
  );
}
