// @polsia:user-owned — private Refer & Earn report and manual payout run.

import type { Metadata } from 'next';
import { ReferralsAdminReport } from '@/components/custom/admin/referrals-report';

export const metadata: Metadata = {
  title: 'Refer & Earn',
  description: 'Admin report for PaidQuick referral earnings and payouts.',
  robots: { index: false, follow: false },
};

export default function AdminReferralsPage() {
  return (
    <div className="grid gap-6">
      <header>
        <p className="text-sm font-medium text-muted-foreground">Administration</p>
        <h1 className="text-3xl font-semibold tracking-normal text-foreground">Refer &amp; Earn</h1>
      </header>
      <ReferralsAdminReport />
    </div>
  );
}
