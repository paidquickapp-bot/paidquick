// @polsia:user-owned

import type { ReactNode } from 'react';
import { DashboardShell } from '@/components/custom/dashboard/dashboard-shell';
import { UiLanguageProvider } from '@/components/custom/ui-language';
import { getDashboardUiLanguage } from '@/lib/i18n/ui-language-server';

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const language = await getDashboardUiLanguage();
  return (
    <UiLanguageProvider initialLanguage={language}>
      <DashboardShell>{children}</DashboardShell>
    </UiLanguageProvider>
  );
}
