// @polsia:user-owned
import type { Metadata } from 'next';
import { QaAccountsPanel } from '@/components/custom/admin/qa-accounts-panel';

export const metadata: Metadata = {
  title: 'QA accounts | PaidQuick Admin',
  description: 'Create, open, and clean up isolated QA accounts.',
};

export default function QaAccountsPage() {
  return <QaAccountsPanel />;
}
