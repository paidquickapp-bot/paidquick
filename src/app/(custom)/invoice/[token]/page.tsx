// @polsia:user-owned — public hosted invoice page shell.
import type { Metadata } from 'next';
import { HostedInvoice } from '@/components/custom/hosted-invoice';

export const metadata: Metadata = {
  title: 'Hosted invoice',
  description: 'Review a PaidQuick invoice and download its PDF.',
  robots: { index: false, follow: false },
};

export default async function HostedInvoicePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <HostedInvoice token={token} />;
}
