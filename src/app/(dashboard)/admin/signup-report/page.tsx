// @polsia:user-owned — private live signup report page.

import type { Metadata } from 'next';
import { SignupReport } from '@/components/custom/admin/signup-report';

export const metadata: Metadata = {
  title: 'Signup report',
  description:
    'Private live account signup report with configurable owner and test email exclusions.',
  robots: { index: false, follow: false },
};

export default function AdminSignupReportPage() {
  return <SignupReport />;
}
