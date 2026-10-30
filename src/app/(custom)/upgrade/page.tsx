// @polsia:user-owned — shared plan-choice page for trial and free accounts.

import type { Metadata } from 'next';
import { ProCheckout } from '@/components/custom/pro-checkout';
import { isHolidayDealAvailable } from '@/lib/business/pro';
import { seoMetadata } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = seoMetadata({
  title: 'Choose a PaidQuick Pro plan',
  description:
    'Compare PaidQuick Pro monthly and annual plans, including the available Holiday Deal options.',
  path: '/upgrade',
});

export default function UpgradePage() {
  return (
    <main className="pro-page min-h-dvh bg-[var(--background)] px-4 py-10 sm:px-6 sm:py-14">
      <ProCheckout
        initialPlan="monthly"
        planChoiceOnly
        holidayDealAvailable={isHolidayDealAvailable()}
      />
    </main>
  );
}
