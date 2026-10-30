// @polsia:user-owned — private daily event and lifecycle analytics page shell.

import type { Metadata } from 'next';
import { ProductFunnelDashboard } from '@/components/custom/admin/product-funnel-dashboard';
import { TikTokCampaignReport } from '@/components/custom/admin/tiktok-campaign-report';

export const metadata: Metadata = {
  title: 'Event analytics',
  description: 'Private PaidQuick daily event counts and six-stage conversion funnel reporting.',
  robots: { index: false, follow: false },
};

export default function AdminAnalyticsPage() {
  return (
    <div className="space-y-8">
      <ProductFunnelDashboard />
      <TikTokCampaignReport />
    </div>
  );
}
