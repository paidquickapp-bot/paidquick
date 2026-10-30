// @polsia:user-owned — Pro income and estimated tax dashboard shell.

import type { Metadata } from 'next';
import { IncomeDashboard } from '@/components/custom/income-dashboard';

export const metadata: Metadata = {
  title: 'Income and tax',
  description: 'Track income, expenses, net cash, and an estimated self-employment tax set-aside.',
  alternates: { canonical: '/dashboard/income' },
};

export default function IncomePage() {
  return <IncomeDashboard />;
}
