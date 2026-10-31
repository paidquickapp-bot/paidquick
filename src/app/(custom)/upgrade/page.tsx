// @polsia:user-owned — shared plan-choice page for trial and free accounts.

import type { Metadata } from 'next';
import { ProCheckout } from '@/components/custom/pro-checkout';
import { seoMetadata } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = seoMetadata({
  title: 'Choose a PaidQuick Pro plan',
  description:
    'Choose PaidQuick Pro: $5/month, or $39/year paid once with no auto-renew (save 35% vs monthly).',
  path: '/upgrade',
});

export default function UpgradePage() {
  return (
    <main className="pro-page min-h-dvh bg-[var(--background)] px-4 py-10 sm:px-6 sm:py-14">
      <ProCheckout initialPlan="monthly" planChoiceOnly />
    </main>
  );
}
