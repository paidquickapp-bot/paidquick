// @polsia:user-owned

import type { Metadata } from 'next';
import { ProWorkspace } from '@/components/custom/pro-workspace';
import { isHolidayDealAvailable } from '@/lib/business/pro';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Pro workspace',
  description: 'Your private PaidQuick Pro workspace and quick access to free business tools.',
  alternates: { canonical: '/dashboard' },
};

export default function DashboardPage() {
  return <ProWorkspace holidayDealAvailable={isHolidayDealAvailable()} />;
}
