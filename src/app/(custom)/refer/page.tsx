// @polsia:user-owned — public "Refer & Earn" page. Signed-in users go straight to their
// dashboard page; everyone else sees how the program works, then signs in or creates an account.
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { PRO_MONTHLY_PRICE_USD, PRO_YEARLY_PRICE_USD } from '@/lib/business/pro';
import {
  formatReferralUsd,
  REFERRAL_DISCLAIMER,
  REFERRAL_HOLD_DAYS,
  REFERRAL_MIN_PAYOUT_CENTS,
  REFERRAL_MONTHLY_REWARD_CENTS,
  REFERRAL_YEARLY_REWARD_CENTS,
  REFERRED_TRIAL_DAYS,
} from '@/lib/business/referrals-rules';
import { getSessionUser } from '@/lib/require-auth';
import { seoMetadata } from '@/lib/seo';

export const metadata: Metadata = seoMetadata({
  title: 'Refer & Earn | PaidQuick',
  description: `Earn ${formatReferralUsd(REFERRAL_MONTHLY_REWARD_CENTS)} every month for every contractor you bring to PaidQuick Pro.`,
  path: '/refer',
});

export const dynamic = 'force-dynamic';

const NEXT = encodeURIComponent('/dashboard/refer');
const monthly = formatReferralUsd(REFERRAL_MONTHLY_REWARD_CENTS);
const yearly = formatReferralUsd(REFERRAL_YEARLY_REWARD_CENTS);
const minimum = formatReferralUsd(REFERRAL_MIN_PAYOUT_CENTS);
const monthlyRewardUsd = REFERRAL_MONTHLY_REWARD_CENTS / 100;

const steps = [
  {
    title: 'Get your link',
    body: 'Sign in (or create a free account) and copy your personal link from Refer & Earn.',
  },
  {
    title: 'Share it',
    body: 'Send it by text, WhatsApp or Facebook to other contractors, cleaners, landscapers and freelancers.',
  },
  {
    title: 'Get paid',
    body: `You earn ${monthly} every month they stay on $${PRO_MONTHLY_PRICE_USD}/month Pro, or ${yearly} for each $${PRO_YEARLY_PRICE_USD} yearly plan.`,
  },
];

const examples = [10, 50, 100];

export default async function ReferPage() {
  const user = await getSessionUser().catch(() => null);
  if (user) redirect('/dashboard/refer');

  return (
    <main className="min-h-screen bg-background">
      <article className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:py-20">
        <header>
          <p className="mb-4 text-sm font-bold uppercase tracking-[0.18em] text-primary">
            PaidQuick Refer &amp; Earn
          </p>
          <h1 className="font-display text-4xl leading-tight tracking-tight text-foreground sm:text-5xl">
            Earn {monthly} every month for every contractor you bring to PaidQuick
          </h1>
          <p className="mt-5 text-lg leading-8 text-muted-foreground">
            Plus {yearly} for every yearly plan. Your friend gets a {REFERRED_TRIAL_DAYS}-day free
            Pro trial instead of 7, no card needed.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href={`/login?next=${NEXT}`}
              className="inline-flex min-h-12 items-center justify-center rounded-xl bg-primary px-6 text-base font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
            >
              Sign in to get your link
            </Link>
            <Link
              href={`/signup?next=${NEXT}`}
              className="inline-flex min-h-12 items-center justify-center rounded-xl border border-border bg-card px-6 text-base font-semibold text-foreground transition-colors hover:bg-accent"
            >
              Create a free account
            </Link>
          </div>
          <p className="mt-3 text-sm text-muted-foreground">
            Joining is free. Free and Pro accounts both get a referral link.
          </p>
        </header>

        <section className="mt-14" aria-labelledby="refer-how">
          <h2 id="refer-how" className="font-display text-2xl text-foreground">
            How it works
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

        <section className="mt-14" aria-labelledby="refer-examples">
          <h2 id="refer-examples" className="font-display text-2xl text-foreground">
            What it can add up to
          </h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {examples.map((count) => (
              <div key={count} className="rounded-2xl border border-border bg-card p-5">
                <p className="text-sm text-muted-foreground">{count} friends on monthly Pro</p>
                <p className="mt-1 text-2xl font-semibold text-foreground">
                  ${(count * monthlyRewardUsd).toLocaleString('en-US')}/month
                </p>
                <p className="text-sm text-muted-foreground">
                  ${(count * monthlyRewardUsd * 12).toLocaleString('en-US')} a year
                </p>
              </div>
            ))}
          </div>
          <p className="mt-4 text-sm leading-6 text-muted-foreground">{REFERRAL_DISCLAIMER}</p>
        </section>

        <section className="mt-14" aria-labelledby="refer-rules">
          <h2 id="refer-rules" className="font-display text-2xl text-foreground">
            The rules, in short
          </h2>
          <ul className="mt-4 list-disc space-y-2 pl-5 leading-7 text-muted-foreground">
            <li>You earn only on people you refer directly, never on their referrals.</li>
            <li>
              Earnings are held {REFERRAL_HOLD_DAYS} days and canceled if the payment is refunded or
              disputed.
            </li>
            <li>
              Paid on the 1st of each month once you reach {minimum}, as cash through Stripe or as
              Pro credit.
            </li>
            <li>No self-referrals or fake accounts.</li>
          </ul>
          <p className="mt-6 text-sm text-muted-foreground">
            <Link
              className="font-semibold text-primary underline-offset-4 hover:underline"
              href="/referral-terms"
            >
              Read the full program terms
            </Link>
          </p>
        </section>
      </article>
    </main>
  );
}
