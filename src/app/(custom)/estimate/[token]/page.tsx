// @polsia:user-owned — public estimate review page shell.
import type { Metadata } from 'next';
import { EstimateReview } from '@/components/custom/estimate-review';

export const metadata: Metadata = {
  title: 'Estimate review',
  description: 'Review and approve a PaidQuick estimate.',
  robots: { index: false, follow: false },
};

export default async function EstimatePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <EstimateReview token={token} />;
}
