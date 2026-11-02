// @polsia:user-owned — Pro subscription screen inside the iPhone/Android apps (store billing).
import type { Metadata } from 'next';
import { StorePaywall } from '@/components/custom/store-paywall';

export const metadata: Metadata = {
  title: 'PaidQuick Pro',
  robots: { index: false, follow: false },
};

export default function AppProPage() {
  return <StorePaywall />;
}
