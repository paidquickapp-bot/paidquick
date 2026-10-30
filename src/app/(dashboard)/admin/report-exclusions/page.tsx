// @polsia:user-owned — admin-managed owner and test email exclusion list.

import type { Metadata } from 'next';
import { ReportExclusionsPanel } from '@/components/custom/admin/report-exclusions-panel';

export const metadata: Metadata = {
  title: 'Report exclusions',
  description: 'Manage owner and test email exclusions across PaidQuick admin reports.',
  robots: { index: false, follow: false },
};

export default function ReportExclusionsPage() {
  return <ReportExclusionsPanel />;
}
