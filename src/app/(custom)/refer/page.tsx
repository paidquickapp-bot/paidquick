// @polsia:user-owned — public "Refer & Earn" entry: signed-in users go to their dashboard page,
// everyone else creates an account first and lands there afterwards.
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/require-auth';

export const metadata: Metadata = {
  title: 'Refer & Earn | PaidQuick',
  robots: { index: false, follow: true },
};

export const dynamic = 'force-dynamic';

export default async function ReferEntryPage() {
  const user = await getSessionUser().catch(() => null);
  redirect(user ? '/dashboard/refer' : '/signup?next=%2Fdashboard%2Frefer');
}
