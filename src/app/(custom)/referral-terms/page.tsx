// @polsia:user-owned — plain-language terms for the PaidQuick "Refer & Earn" program.
import type { Metadata } from 'next';
import Link from 'next/link';
import {
  formatReferralUsd,
  REFERRAL_HOLD_DAYS,
  REFERRAL_MIN_PAYOUT_CENTS,
  REFERRAL_MONTHLY_REWARD_CENTS,
  REFERRAL_YEARLY_REWARD_CENTS,
  REFERRED_TRIAL_DAYS,
} from '@/lib/business/referrals-rules';
import { seoMetadata } from '@/lib/seo';

export const metadata: Metadata = seoMetadata({
  title: 'Refer & Earn terms | PaidQuick',
  description: 'The plain-language rules for the PaidQuick Refer & Earn program.',
  path: '/referral-terms',
});

const monthly = formatReferralUsd(REFERRAL_MONTHLY_REWARD_CENTS);
const yearly = formatReferralUsd(REFERRAL_YEARLY_REWARD_CENTS);
const minimum = formatReferralUsd(REFERRAL_MIN_PAYOUT_CENTS);

const sections: Array<{ id: string; title: string; items: string[] }> = [
  {
    id: 'how',
    title: 'How it works',
    items: [
      'Anyone with a PaidQuick account, Free or Pro, gets a personal referral link.',
      `People who create a PaidQuick account through your link get a ${REFERRED_TRIAL_DAYS}-day free Pro trial instead of the usual 7 days.`,
      `You earn ${monthly} for every paid month of a referred person’s $5/month Pro subscription, for as long as they keep paying, and ${yearly} for each $39 one-year prepaid purchase they make (the first year and every repeat year).`,
      'A referral is linked to the first referral link the person opened in the last 60 days, and only if they create their account in that browser. Once an account is linked to a referrer, that link never changes.',
    ],
  },
  {
    id: 'one-level',
    title: 'One level only',
    items: [
      'You earn only on payments from people you referred directly. You never earn anything from the people they refer.',
    ],
  },
  {
    id: 'real-payments',
    title: 'Earnings come only from real payments',
    items: [
      'Free trials, $0 invoices and test accounts do not earn anything.',
      `Each earning is held for ${REFERRAL_HOLD_DAYS} days after the payment. If that payment is refunded or disputed (a chargeback), the earning is canceled. If it was already paid out, the amount is subtracted from your next payout.`,
    ],
  },
  {
    id: 'no-abuse',
    title: 'No self-referrals or fake accounts',
    items: [
      'You cannot refer yourself, a second account of yours, or accounts created only to collect rewards.',
      'PaidQuick may withhold or cancel earnings and remove anyone from the program for abuse, spam, misleading promotion or breaking these terms.',
    ],
  },
  {
    id: 'payouts',
    title: 'Payouts',
    items: [
      `Payouts happen once a month, on the 1st, when your available balance is at least ${minimum}. Smaller balances roll over to the next month.`,
      'Cash payouts are sent through Stripe to the bank account you add during Stripe’s secure setup. You need a Stripe payout account in the United States to receive cash.',
      'Instead of cash you can choose PaidQuick Pro credit: $2.50 of credit for every $2.00 earned. Credit is added to your PaidQuick billing account and applies to your monthly Pro plan’s invoices. Credit has no cash value.',
    ],
  },
  {
    id: 'taxes',
    title: 'Taxes',
    items: [
      'Referral rewards may be taxable income. Stripe collects the tax information it needs during payout setup and may send you a tax form (such as a 1099) if you receive $600 or more in a calendar year. You are responsible for your own taxes.',
    ],
  },
  {
    id: 'disclosure',
    title: 'Tell people you earn a reward',
    items: [
      'If you share your link publicly (social media, videos, websites, groups), clearly say that you earn a reward — for example “#ad” or “I earn a referral reward”.',
      'Do not make claims about PaidQuick that are not true, and do not promise anyone income.',
    ],
  },
  {
    id: 'examples',
    title: 'Examples are not promises',
    items: [
      'Any earnings examples or calculators are illustrations only, not a promise of income. You earn only when people you refer pay for Pro, and only while they stay.',
    ],
  },
  {
    id: 'changes',
    title: 'Changes to the program',
    items: ['PaidQuick may change or end the program with notice, given in the app or by email.'],
  },
];

export default function ReferralTermsPage() {
  return (
    <main className="min-h-screen bg-background">
      <article className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:py-24">
        <header className="border-b border-border pb-10">
          <p className="mb-4 text-sm font-bold uppercase tracking-[0.18em] text-primary">
            PaidQuick Refer &amp; Earn
          </p>
          <h1 className="font-display text-4xl leading-tight tracking-tight text-foreground sm:text-5xl">
            Referral program terms
          </h1>
          <p className="mt-5 text-base leading-7 text-muted-foreground">
            The short, plain-language rules. These terms add to the{' '}
            <Link
              className="font-semibold text-primary underline-offset-4 hover:underline"
              href="/terms"
            >
              PaidQuick Terms of Service
            </Link>
            .
          </p>
        </header>

        <div className="mt-12 space-y-10 text-[1.02rem] leading-8 text-muted-foreground">
          {sections.map((section) => (
            <section key={section.id} id={section.id} className="scroll-mt-24">
              <h2 className="font-display text-2xl text-foreground">{section.title}</h2>
              <ul className="mt-4 list-disc space-y-2 pl-5">
                {section.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <footer className="mt-14 border-t border-border pt-8 text-sm text-muted-foreground">
          <p>
            Questions?{' '}
            <Link
              className="font-semibold text-primary underline-offset-4 hover:underline"
              href="/contact"
            >
              Contact us
            </Link>
            . Ready to share?{' '}
            <Link
              className="font-semibold text-primary underline-offset-4 hover:underline"
              href="/refer"
            >
              Open Refer &amp; Earn
            </Link>
            .
          </p>
        </footer>
      </article>
    </main>
  );
}
