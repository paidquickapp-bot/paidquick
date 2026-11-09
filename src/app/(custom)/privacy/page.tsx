// @polsia:user-owned — static public privacy policy draft.
import type { Metadata } from 'next';
import Link from 'next/link';
import { getPublicProPricingSummary } from '@/lib/business/pro';
import { seoMetadata } from '@/lib/seo';

export const metadata: Metadata = seoMetadata({
  title: 'Privacy Policy | PaidQuick',
  description: 'How PaidQuick handles information used by its invoice, budget, and Pro tools.',
  path: '/privacy',
});

export const dynamic = 'force-dynamic';

const sections = [
  ['scope', '1. Scope'],
  ['information', '2. Information we handle'],
  ['tools', '3. Free tools'],
  ['accounts', '4. Accounts and verification'],
  ['payments', '5. Payments'],
  ['tiktok', '6. TikTok, Meta and Google Ads browser tags'],
  ['providers', '7. Service providers and security'],
  ['retention', '8. Retention and deletion'],
  ['rights', '9. Your rights'],
  ['children', '10. Children'],
  ['changes', '11. Policy changes'],
  ['contact', '12. Contact'],
] as const;

export default function PrivacyPage() {
  const pricingSummary = getPublicProPricingSummary();

  return (
    <main className="min-h-screen bg-background">
      <article className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:py-24">
        <header className="border-b border-border pb-10">
          <p className="mb-4 text-sm font-bold uppercase tracking-[0.18em] text-primary">
            PaidQuick legal
          </p>
          <h1 className="font-display text-4xl leading-tight tracking-tight text-foreground sm:text-5xl">
            Privacy Policy
          </h1>
          <p className="mt-5 text-base leading-7 text-muted-foreground">
            Effective date: <strong className="text-foreground">October 14, 2026</strong>
          </p>
        </header>

        <nav
          aria-label="Privacy Policy sections"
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
          <section id="scope" className="scroll-mt-24">
            <h2 className="font-display text-2xl text-foreground">1. Scope</h2>
            <p className="mt-4">
              This Privacy Policy explains how{' '}
              <strong className="text-foreground">
                William Wallace, doing business as PaidQuick
              </strong>{' '}
              (“PaidQuick,” “we,” or “us”) handles information when you use the PaidQuick website,
              free invoice generator, budget planner, or PaidQuick Pro. It applies to information
              handled through these services and does not apply to third-party websites linked from
              them.
            </p>
          </section>

          <section id="information" className="scroll-mt-24">
            <h2 className="font-display text-2xl text-foreground">2. Information we handle</h2>
            <p className="mt-4">
              Depending on the feature you use, we may handle account details you provide, such as
              your email address and email-verification status; information you enter into the
              budget planner; invoice content you enter into the browser-based invoice generator;
              payment and subscription records; and technical information needed to operate and
              protect the service.
            </p>
            <p className="mt-4">
              We do not need your invoice content to create a free PDF. Review the feature-specific
              details below for how each tool works.
            </p>
          </section>

          <section id="tools" className="scroll-mt-24">
            <h2 className="font-display text-2xl text-foreground">3. Free tools</h2>
            <p className="mt-4">
              The invoice generator is designed to work without an account. Invoice details you
              enter are kept in the browser while you draft. When you request a PDF download, the
              details needed to render that document are sent to the PDF service. Do not enter
              information you do not want included in the document or handled by your browser and
              PDF request.
            </p>
            <p className="mt-4">
              The budget planner stores anonymous budget data through the PaidQuick budget service
              and associates it with an anonymous cookie so your planner can work across requests.
              It is not a public budget, and this page does not display any user’s budget records.
            </p>
          </section>

          <section id="accounts" className="scroll-mt-24">
            <h2 className="font-display text-2xl text-foreground">4. Accounts and verification</h2>
            <p className="mt-4">
              If you create an account or use Pro, PaidQuick handles the account and session
              information needed to sign you in, protect your account, and verify your email
              address. Authenticated features are designed to keep account-specific information
              within the signed-in experience rather than on public pages.
            </p>
            <p className="mt-4">Trial eligibility signals are used to prevent trial abuse.</p>
          </section>

          <section id="payments" className="scroll-mt-24">
            <h2 className="font-display text-2xl text-foreground">5. Payments</h2>
            <p className="mt-4">
              {pricingSummary} Pro features pause after 7 days unless you choose a plan, while your
              account data is retained and Free features continue. PaidQuick receives the
              subscription information needed to provide Pro and support billing. PaidQuick never
              processes or holds payments from your clients; invoice payment options connect to your
              own Venmo, Cash App, PayPal, or Zelle account.
            </p>
          </section>

          <section id="tiktok" className="scroll-mt-24">
            <h2 className="font-display text-2xl text-foreground">
              6. TikTok, Meta and Google Ads browser tags
            </h2>
            <p className="mt-4">
              With your permission, PaidQuick uses the TikTok and Meta browser pixels and the Google
              Ads tag to measure advertising and product-funnel performance. They are non-essential
              tools. The TikTok and Meta pixels are not loaded and do not send browser events until
              you choose to allow optional ad measurement. The Google Ads tag uses Google Consent
              Mode: until you choose, it loads with every consent setting denied and sends only
              basic cookieless signals (no advertising cookies, no personalization) so ad visits and
              signups can be counted in aggregate. Choosing “Decline optional tracking” turns all
              three off. The Meta pixel is associated with the “PaidQuick Website” dataset (ID
              2106812539953646). The Google Ads tag only measures visits and account signups that
              came from PaidQuick ads; ad personalization is always left off.
            </p>
            <p className="mt-4">
              When enabled, TikTok, Meta and Google may receive browser and device information
              needed for their pixels, such as your IP address, browser/device identifiers and
              characteristics, page URL, referrer, and interactions with PaidQuick pages and
              buttons. We use those signals for advertising measurement and to understand which
              parts of the public funnel are used. Pixel events do not include your email address,
              name, account password, or invoice contents.
            </p>
            <p className="mt-4">
              You can refuse or later reopen the “Privacy choices” control to change this choice.
              You can also use your browser’s storage and privacy controls and TikTok’s, Meta’s and
              Google’s own privacy and advertising controls. First-party PaidQuick product telemetry
              is separate from these optional browser pixels and continues to support basic product
              operations when tracking is declined or unavailable.
            </p>
          </section>

          <section id="providers" className="scroll-mt-24">
            <h2 className="font-display text-2xl text-foreground">
              7. Service providers and security
            </h2>
            <p className="mt-4">
              We use service providers for hosted payment processing and for authentication,
              sessions, and email verification. Providers process information only as needed for
              their services and under their own terms and policies. The currently identified
              payment provider is Stripe.
            </p>
            <p className="mt-4">
              We use reasonable technical and organizational measures intended to protect
              information. No online service can promise absolute security, and you should use a
              unique password and protect access to your account and devices.
            </p>
          </section>

          <section id="retention" className="scroll-mt-24">
            <h2 className="font-display text-2xl text-foreground">8. Retention and deletion</h2>
            <p className="mt-4">
              PaidQuick retains information for as long as needed to provide the service, maintain
              account and billing records, meet legal obligations, resolve disputes, and enforce
              agreements. We retain data while your account is open and for up to 3 years after
              closure for tax, legal, and accounting records, then the data is deleted or
              anonymized. You may request deletion as described below, subject to records we must
              keep.
            </p>
          </section>

          <section id="rights" className="scroll-mt-24">
            <h2 className="font-display text-2xl text-foreground">9. Your rights</h2>
            <p className="mt-4">
              You may contact us to ask about access, correction, deletion, or other rights that
              apply to your information. The applicable rights and the request-verification process
              depend on your location. Send privacy-rights requests to{' '}
              <a
                className="font-semibold text-primary underline-offset-4 hover:underline"
                href="mailto:support@paidquickapp.com"
              >
                support@paidquickapp.com
              </a>
              . We require identity verification and will respond within 30 days.
            </p>
          </section>

          <section id="children" className="scroll-mt-24">
            <h2 className="font-display text-2xl text-foreground">10. Children</h2>
            <p className="mt-4">
              PaidQuick is not directed to anyone under{' '}
              <strong className="text-foreground">18</strong>. We do not knowingly collect personal
              information from children who are below the applicable age. If you believe a child
              provided information, contact us so we can review the request.
            </p>
          </section>

          <section id="changes" className="scroll-mt-24">
            <h2 className="font-display text-2xl text-foreground">11. Policy changes</h2>
            <p className="mt-4">
              We may update this policy when the service, law, or our information practices change.
              We will post the updated version here and change the effective date. Material changes
              will be communicated through the service or another appropriate method when required.
            </p>
          </section>

          <section id="contact" className="scroll-mt-24">
            <h2 className="font-display text-2xl text-foreground">12. Contact</h2>
            <p className="mt-4">
              Questions or privacy requests can be sent to{' '}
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
              See the{' '}
              <Link
                className="font-semibold text-primary underline-offset-4 hover:underline"
                href="/terms"
              >
                Terms of Service
              </Link>{' '}
              for the rules that apply when you use PaidQuick.
            </p>
          </section>
        </div>
      </article>
    </main>
  );
}
