// @polsia:user-owned — start screen of the PaidQuick iPhone/Android apps (see /mobile).
import type { Metadata } from 'next';
import { AppStart } from '@/components/custom/app-start';

export const metadata: Metadata = {
  title: 'PaidQuick',
  robots: { index: false, follow: false },
};

export default function AppStartPage() {
  return <AppStart />;
}
