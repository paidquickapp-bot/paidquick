// @polsia:user-owned — public change order review page shell.
import type { Metadata } from 'next';
import { ChangeOrderReview } from '@/components/custom/change-order-review';

export const metadata: Metadata = {
  title: 'Change order review',
  description: 'Review and approve a change order to your agreement.',
  robots: { index: false, follow: false },
};

export default async function ChangeOrderPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <ChangeOrderReview token={token} />;
}
