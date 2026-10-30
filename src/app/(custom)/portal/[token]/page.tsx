// @polsia:user-owned — no-signup client invoice portal shell.
import type { Metadata } from 'next';
import { ClientInvoicePortal } from '@/components/custom/client-invoice-portal';

export const metadata: Metadata = {
  title: 'Client invoice portal',
  description: 'Review invoices, pay an open balance, and download receipts from a private link.',
  robots: { index: false, follow: false },
};

export default async function ClientPortalPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <ClientInvoicePortal token={token} />;
}
