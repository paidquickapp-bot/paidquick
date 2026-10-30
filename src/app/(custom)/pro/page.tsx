// @polsia:user-owned — private PaidQuick Pro access and checkout surface.

import type { Metadata } from 'next';
import { ProCheckout } from '@/components/custom/pro-checkout';
import { isHolidayDealAvailable, isProPlanKey, type ProPlanKey } from '@/lib/business/pro';
import { seoMetadata } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = seoMetadata({
  title: 'PaidQuick Pro',
  description:
    'Use PaidQuick Pro for estimates, optional deposits, and hosted invoices with your own Venmo, Cash App, PayPal, or Zelle payment links.',
  path: '/pro',
});

interface ProPageProps {
  searchParams?: Promise<{
    plan?: string | string[];
    checkout?: string | string[];
    continuation?: string | string[];
  }>;
}

export default async function ProPage({ searchParams }: ProPageProps) {
  const params = await searchParams;
  const requestedPlan = typeof params?.plan === 'string' ? params.plan : null;
  const plan: ProPlanKey = isProPlanKey(requestedPlan) ? requestedPlan : 'monthly';

  return (
    <main className="pro-page min-h-dvh bg-[var(--background)] px-4 py-10 sm:px-6 sm:py-14">
      <ProCheckout
        initialPlan={plan}
        cancelled={params?.checkout === 'cancelled'}
        holidayDealAvailable={isHolidayDealAvailable()}
        continueHolidayAnnual={params?.continuation === 'holiday'}
      />
    </main>
  );
}
