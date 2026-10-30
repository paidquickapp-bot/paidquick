// @polsia:user-owned — private monthly invoice PDF usage report page.

import type { Metadata } from 'next';
import { InvoiceUsageReport } from '@/components/custom/admin/invoice-usage-report';

export const metadata: Metadata = {
  title: 'Invoice PDF usage',
  description: 'Private current UTC-month free invoice PDF usage report.',
  robots: { index: false, follow: false },
};

export default function AdminInvoiceUsagePage() {
  return <InvoiceUsageReport />;
}
