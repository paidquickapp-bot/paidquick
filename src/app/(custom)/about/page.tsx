// @polsia:user-owned — About PaidQuick: who built it and why.
import type { Metadata } from 'next';
import Link from 'next/link';
import { ProtectedEmailLink } from '@/components/custom/protected-email-link';
import { BreadcrumbJsonLd, JsonLd } from '@/components/custom/seo/structured-data';
import { Button } from '@/components/ui/button';
import { PRO_MONTHLY_PRICE_USD, PRO_YEARLY_PRICE_USD } from '@/lib/business/pro';
import { seoMetadata } from '@/lib/seo';
import { siteUrl } from '@/lib/site';
import { supportEmail } from '@/lib/support-contact';

export const metadata: Metadata = seoMetadata({
  title: 'About PaidQuick | Built in Jacksonville, Florida',
  description:
    'PaidQuick was built in Jacksonville, Florida by William Wallace to help small service businesses get paid without expensive software.',
  path: '/about',
});

const linkClass =
  'font-semibold text-primary underline decoration-primary/30 underline-offset-4 transition-colors hover:text-primary/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2';

export default function AboutPage() {
  return (
    <main className="min-h-screen overflow-x-clip bg-background text-foreground">
      <BreadcrumbJsonLd
        items={[
          { name: 'Home', path: '/' },
          { name: 'About', path: '/about' },
        ]}
      />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'AboutPage',
          url: `${siteUrl}/about`,
          mainEntity: {
            '@type': 'Organization',
            name: 'PaidQuick',
            url: siteUrl,
            email: supportEmail,
            founder: { '@type': 'Person', name: 'William Wallace' },
            foundingLocation: { '@type': 'Place', name: 'Jacksonville, Florida' },
          },
        }}
      />
      <article className="mx-auto max-w-3xl px-4 py-12 sm:px-8 sm:py-20">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">About PaidQuick</p>
        <h1 className="mt-5 font-display text-[2.25rem] leading-[1.06] tracking-tight text-balance sm:text-6xl">
          Built so small businesses can get paid without the expensive software
        </h1>

        <div className="mt-8 space-y-6 text-base leading-8 sm:text-lg sm:leading-9">
          <p>
            PaidQuick was built in Jacksonville, Florida by William Wallace. The idea is simple: the
            people who mow yards, clean houses, wash driveways, paint rooms and fix what is broken
            should be able to send a clear invoice and get paid, without paying for big accounting
            software they will never fully use.
          </p>
          <p>
            A lot of that work is paid by Venmo, Cash App, Zelle or PayPal, and a lot of the people
            doing it work from a phone, not a desk. So PaidQuick starts there. The invoice tool is
            free, with no limit on invoices and no account needed. You fill it in, your payment
            details print on the PDF, and you send it. The money goes straight to you; PaidQuick
            never holds it.
          </p>
          <p>
            Many of the business owners PaidQuick is made for speak Spanish, or have customers who
            do, so the site and the invoices work in English and Spanish.
          </p>
          <p>
            For people who want more help, there is{' '}
            <Link href="/pro" className={linkClass}>
              PaidQuick Pro
            </Link>
            : an online invoice link with tap-to-pay buttons, card payments through your own Stripe
            account, estimates with deposits, automatic reminders and recurring invoices. It is $
            {PRO_MONTHLY_PRICE_USD} a month, or ${PRO_YEARLY_PRICE_USD} for a year paid once with no
            auto-renew, and you can try it free for 7 days without a card.
          </p>
          <p>
            PaidQuick keeps changing based on what the people using it say. If something is
            confusing, broken or missing, we want to hear it. Email{' '}
            <ProtectedEmailLink email={supportEmail} className={`break-words ${linkClass}`} /> or
            use the{' '}
            <Link href="/contact" className={linkClass}>
              contact page
            </Link>
            .
          </p>
        </div>

        <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <Button asChild size="lg" className="h-12 rounded-full px-6 text-base font-semibold">
            <Link href="/invoice">Make a free invoice</Link>
          </Button>
          <Button
            asChild
            size="lg"
            variant="outline"
            className="h-12 rounded-full px-6 text-base font-semibold"
          >
            <Link href="/for">Find your trade</Link>
          </Button>
        </div>
      </article>
    </main>
  );
}
