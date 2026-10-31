// @polsia:user-owned — private report for one-time prepaid Pro year purchases.

import type { Metadata } from 'next';
import { ProHolidayPurchasesReport } from '@/components/custom/admin/pro-holiday-purchases-report';

export const metadata: Metadata = {
  title: 'Prepaid year purchases',
  description: 'Admin report for PaidQuick Pro one-time prepaid year purchases.',
  robots: { index: false, follow: false },
};

export default function AdminProHolidayPurchasesPage() {
  return (
    <div className="grid gap-6">
      <header>
        <p className="text-sm font-medium text-muted-foreground">Administration</p>
        <h1 className="text-3xl font-semibold tracking-normal text-foreground">
          Prepaid year purchases
        </h1>
      </header>
      <ProHolidayPurchasesReport />
    </div>
  );
}
