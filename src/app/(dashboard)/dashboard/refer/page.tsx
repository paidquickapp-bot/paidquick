// @polsia:user-owned — Refer & Earn dashboard page (Free and Pro accounts).

import type { Metadata } from 'next';
import { ReferEarnDashboard } from '@/components/custom/refer-earn-dashboard';

export const metadata: Metadata = {
  title: 'Refer & Earn',
  description:
    'Share your PaidQuick link and earn $2 a month for every contractor who stays on Pro.',
  alternates: { canonical: '/dashboard/refer' },
  robots: { index: false, follow: false },
};

export default function ReferPage() {
  return <ReferEarnDashboard />;
}
