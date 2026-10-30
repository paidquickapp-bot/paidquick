// @polsia:user-owned — private Pro trial reporting page.
import type { Metadata } from 'next';
import { ProTrialsReport } from '@/components/custom/admin/pro-trials-report';

export const metadata: Metadata = {
  title: 'Pro trial report',
  description: 'Admin report for Pro trial starts, conversions, and send-cap activity.',
  robots: { index: false, follow: false },
};

export default function AdminProTrialsPage() {
  return (
    <div className="grid gap-6">
      <header>
        <p className="text-sm font-medium text-muted-foreground">Administration</p>
        <h1 className="text-3xl font-semibold tracking-normal text-foreground">Pro trial report</h1>
      </header>
      <ProTrialsReport />
    </div>
  );
}
