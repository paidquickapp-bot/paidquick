// @polsia:user-owned — static public terms of service draft.
import type { Metadata } from 'next';
import Link from 'next/link';
import { getPublicProPricingSummary, isHolidayDealAvailable } from '@/lib/business/pro';
import { seoMetadata } from '@/lib/seo';

export const metadata: Metadata = seoMetadata({
  title: 'Terms of Service | PaidQuick',
  description: 'The terms for using PaidQuick’s invoice, budget, and Pro tools.',
  path: '/terms',
});

export const dynamic = 'force-dynamic';

const sections = [
  ['acceptance', '1. Acceptance and eligibility'],
  ['tools', '2. Free tools and your content'],
  ['pro', '3. PaidQuick Pro'],
  ['holiday-deal', 'Holiday Deal'],
  ['billing', '4. Billing and hosted checkout'],
  ['use', '5. Acceptable use'],
  ['ownership', '6. Ownership'],
  ['advice', '7. No professional advice'],
  ['availability', '8. Availability and disclaimers'],
  ['liability', '9. Limitation of liability'],
  ['termination', '10. Termination'],
  ['law', '11. Governing law'],
  ['changes', '12. Changes'],
  ['contact', '13. Contact'],
] as const;

export default function TermsPage() {
  const holidayDealAvailable = isHolidayDealAvailable();
  const pricingSummary = getPublicProPricingSummary();

  return (
    <main className="min-h-screen bg-background">
      <article className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:py-24">
        <header className="border-b border-border pb-10">
          <p className="mb-4 text-sm font-bold uppercase tracking-[0.18em] text-primary">
            PaidQuick legal
          </p>
          <h1 className="font-display text-4xl leading-tight tracking-tight text-foreground sm:text-5xl">
            Terms of Service
          </h1>
          <p className="mt-5 text-base leading-7 text-muted-foreground">
            Effective date: <strong className="text-foreground">October 14, 2026</strong>
          </p>
        </header>

        <nav
          aria-label="Terms of Service sections"
          className="my-10 rounded-2xl border border-border bg-card p-5"
        >
          <p className="mb-3 font-display text-lg text-card-foreground">On this page</p>
          <ol className="grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
            {sections.map(([id, label]) => (
              <li key={id}>
                <a
                  className="underline-offset-4 hover:text-foreground hover:underline"
                  href={`#${id}`}
                >
                  {label}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="space-y-12 text-[1.02rem] leading-8 text-muted-foreground">
          <section id="acceptance" className="scroll-mt-24">
            <h2 className="font-display text-2xl text-foreground">1. Acceptance and eligibility</h2>
            <p className="mt-4">
              These Terms of Service are an agreement between you and{' '}
              <strong className="text-foreground">
                William Wallace, doing business as PaidQuick
              </strong>{' '}
              ("PaidQuick," "we," or "us"). By accessing or using PaidQuick, you agree to these
              terms and our{' '}
              <Link
                className="font-semibold text-primary underline-offset-4 hover:underline"
                href="/privacy"
              >
                Privacy Policy
              </Link>
              . If you do not agree, do not use the service.
            </p>
            <p className="mt-4">
              You must be at least <strong className="text-foreground">18</strong> to use PaidQuick.
            </p>
          </section>

          <section id="tools" className="scroll-mt-24">
            <h2 className="font-display text-2xl text-foreground">
              2. Free tools and your content
            </h2>
            <p className="mt-4">
              PaidQuick provides a free invoice generator and budget planner. You are responsible
              for the accuracy, legality, and permissions for information you enter, including
              invoice names, amounts, descriptions, client details, and budget entries. Keep your
              own copies of anything important.
            </p>
            <p className="mt-4">
              You give PaidQuick the limited permission needed to process your submitted content to
              provide the feature you requested. You keep your rights in your content, subject to
              any rights needed to operate, secure, and improve the service.
            </p>
          </section>

          <section id="pro" className="scroll-mt-24">
            <h2 className="font-display text-2xl text-foreground">3. PaidQuick Pro</h2>
            <p className="mt-4">
              <strong className="text-foreground">{pricingSummary}</strong> At the end of 7 days,
              Pro features pause unless you choose a plan. Your account data is retained and Free
              features continue. A paid plan starts only if you select and authorize it through
              checkout. The Pro experience requires an account. Features described as planned in the
              product experience are not promised features and may change or never be released.
            </p>
          </section>

          <section id="holiday-deal" className="scroll-mt-24">
            <h2 className="font-display text-2xl text-foreground">Holiday Deal</h2>
            <p className="mt-4">
              The $5/month price stays locked while your subscription remains active. The $39
              one-time purchase provides 12 months of Pro starting after any trial and does not
              auto-renew. Renew at $90/year only if you choose. No auto-renewal. Regular prices are
              $9/month or $90/year.
            </p>
            <p className="mt-4">
              The offer ends Dec 31, 2026 at 11:59 PM ET. The existing 7-day free trial remains
              available with no card needed.
            </p>
          </section>

          <section id="billing" className="scroll-mt-24">
            <h2 className="font-display text-2xl text-foreground">
              4. Billing and hosted checkout
            </h2>
            <p className="mt-4">
              {holidayDealAvailable
                ? 'During the Holiday Deal, the available choices are the $5/month subscription or the $39 one-time purchase described above. Regular subscription prices are $9/month or $90/year. Review the selected price and payment type in hosted checkout before authorizing it. '
                : 'To continue with a paid Pro plan, choose $9/month or $90/year and authorize that subscription through the hosted checkout. '}
              The selected subscription recurs at its stated interval until canceled through the
              billing portal. Payment details, receipts, taxes, refunds, and other subscription
              terms may also be governed by the checkout provider’s terms and policies.
            </p>
            <p className="mt-4">
              PaidQuick never processes or holds payments from your clients. Invoice payment options
              connect to your own Venmo, Cash App, PayPal, or Zelle account. You can manage a paid
              Pro subscription through the hosted Manage billing portal in your PaidQuick account.
            </p>
          </section>

          <section id="use" className="scroll-mt-24">
            <h2 className="font-display text-2xl text-foreground">5. Acceptable use</h2>
            <p className="mt-4">You may not use PaidQuick to:</p>
            <ul className="mt-4 list-disc space-y-2 pl-6">
              <li>
                break the law, infringe another person’s rights, or submit content you cannot
                lawfully use;
              </li>
              <li>send deceptive, fraudulent, abusive, or malicious invoices or communications;</li>
              <li>probe, disrupt, overload, reverse engineer, or bypass security controls; or</li>
              <li>
                interfere with another person’s access or use automated means to abuse the service.
              </li>
            </ul>
          </section>

          <section id="ownership" className="scroll-mt-24">
            <h2 className="font-display text-2xl text-foreground">6. Ownership</h2>
            <p className="mt-4">
              PaidQuick and its software, design, text, trademarks, and service materials are owned
              by PaidQuick or its licensors and are protected by applicable law. Except for the
              limited right to use the service under these terms, no rights are transferred to you.
              PaidQuick and the PaidQuick name are not claims about ownership of your invoice or
              budget content.
            </p>
          </section>

          <section id="advice" className="scroll-mt-24">
            <h2 className="font-display text-2xl text-foreground">7. No professional advice</h2>
            <p className="mt-4">
              PaidQuick is a software tool, not a tax, legal, accounting, financial, or other
              professional adviser. Invoices, budget totals, trial terms, and other outputs may be
              incomplete or unsuitable for your circumstances. Review them and seek qualified advice
              before relying on them.
            </p>
          </section>

          <section id="availability" className="scroll-mt-24">
            <h2 className="font-display text-2xl text-foreground">
              8. Availability and disclaimers
            </h2>
            <p className="mt-4">
              We work to keep PaidQuick available and useful, but access may be interrupted for
              maintenance, updates, security events, provider outages, or circumstances outside our
              control. PaidQuick is provided on an “as available” basis to the maximum extent
              allowed by law. We do not promise that the service will always be uninterrupted,
              error-free, or suitable for every purpose.
            </p>
          </section>

          <section id="liability" className="scroll-mt-24">
            <h2 className="font-display text-2xl text-foreground">9. Limitation of liability</h2>
            <p className="mt-4">
              To the extent permitted by law, PaidQuick’s liability is capped at the greater of
              amounts paid to PaidQuick in the 12 months before the claim or US$100. Nothing in
              these terms excludes or limits liability that cannot legally be excluded or limited.
            </p>
          </section>

          <section id="termination" className="scroll-mt-24">
            <h2 className="font-display text-2xl text-foreground">10. Termination</h2>
            <p className="mt-4">
              You may stop using PaidQuick at any time. We may suspend or end access when reasonably
              needed to protect the service, enforce these terms, address misuse, or comply with
              law. Terms that by their nature should continue after access ends will continue,
              including ownership, disclaimers, limitations, and dispute provisions.
            </p>
          </section>

          <section id="law" className="scroll-mt-24">
            <h2 className="font-display text-2xl text-foreground">11. Governing law</h2>
            <p className="mt-4">
              These terms are governed by the law of the State of Florida, without regard to
              conflict-of-law principles. Disputes must be heard in state or federal courts located
              in St. Johns County, Florida, subject to any mandatory rights you have under the law
              where you live.
            </p>
          </section>

          <section id="changes" className="scroll-mt-24">
            <h2 className="font-display text-2xl text-foreground">12. Changes</h2>
            <p className="mt-4">
              We may change these terms as PaidQuick changes or as required by law. We will post the
              revised terms here and update the effective date. If a change is material, we will
              give notice through the service or another appropriate method when required.
              Continuing to use PaidQuick after the revised terms take effect means you accept them.
            </p>
          </section>

          <section id="contact" className="scroll-mt-24">
            <h2 className="font-display text-2xl text-foreground">13. Contact</h2>
            <p className="mt-4">
              Questions about these terms can be sent to{' '}
              <a
                className="font-semibold text-primary underline-offset-4 hover:underline"
                href="mailto:support@paidquickapp.com"
              >
                support@paidquickapp.com
              </a>
              . PaidQuick’s mailing address is{' '}
              <strong className="text-foreground">
                145 Beachwalk Shr Dr, Suite 102-103, St Johns, FL 32259
              </strong>
              .
            </p>
            <p className="mt-4">
              Read the{' '}
              <Link
                className="font-semibold text-primary underline-offset-4 hover:underline"
                href="/privacy"
              >
                Privacy Policy
              </Link>{' '}
              to learn how information is handled.
            </p>
          </section>
        </div>
      </article>
    </main>
  );
}
