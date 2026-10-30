// @polsia:user-owned
import type { Metadata } from 'next';
import { QaEmailLogPanel } from '@/components/custom/admin/qa-email-log-panel';

export const metadata: Metadata = {
  title: 'QA emails | PaidQuick Admin',
  description: 'Review email content captured for explicitly QA-labelled accounts.',
};

export default function QaEmailsPage() {
  return <QaEmailLogPanel />;
}
