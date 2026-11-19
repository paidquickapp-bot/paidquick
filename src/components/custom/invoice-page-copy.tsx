// @polsia:user-owned — /invoice page copy that follows the UI language switch.
'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useUiCopy, useUiLanguage } from '@/components/custom/ui-language';
import { apiFetch } from '@/lib/api-client';
import { useSession } from '@/lib/auth-client';
import { tradeStarterOption } from '@/lib/business/trade-starter-options';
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

/** "Lawn care" -> "lawn care" for mid-sentence use; leaves "HVAC" alone. */
export function tradeInSentence(label: string): string {
  const [first = '', second = ''] = label;
  return second && second === second.toLowerCase() ? first.toLowerCase() + label.slice(1) : label;
}

export function InvoicePageIntro({ trade }: { trade?: string } = {}) {
  const copy = useUiCopy().invoicePage;
  const { language } = useUiLanguage();
  // Pro members see the Pro editor on this page, so the heading must not say "free".
  const activePro = useActivePro();
  // A trade link (/invoice?trade=painting) gets a matching heading: "Free painting invoice".
  const tradeOption = trade ? tradeStarterOption(trade) : undefined;
  const tradeLabel = tradeOption ? tradeInSentence(tradeOption[language]) : null;
  return (
    <section className="invoice-intro" aria-labelledby="invoice-title">
      <p className="invoice-kicker">{activePro ? copy.proKicker : copy.kicker}</p>
      <h1 id="invoice-title">
        {activePro ? copy.proTitle : tradeLabel ? copy.tradeTitle(tradeLabel) : copy.title}
      </h1>
      <p>{activePro ? copy.proBody : tradeLabel ? copy.tradeBody : copy.body}</p>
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
