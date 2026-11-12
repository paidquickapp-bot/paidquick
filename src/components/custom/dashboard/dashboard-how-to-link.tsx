// @polsia:user-owned — how-to guide link labelled in the dashboard UI language.
'use client';

import { type HowToGuideId, HowToLink } from '@/components/custom/how-to-link';
import { useUiLanguage } from '@/components/custom/ui-language';
import { dashboardCopy } from '@/lib/i18n/dashboard-copy';

export function DashboardHowToLink({
  guide,
  className = '',
}: {
  guide: HowToGuideId;
  className?: string;
}) {
  const { language } = useUiLanguage();
  // English keeps HowToLink's default label (and its descriptive accessible name).
  return language === 'es' ? (
    <HowToLink guide={guide} className={className} label={dashboardCopy('es').common.howTo} />
  ) : (
    <HowToLink guide={guide} className={className} />
  );
}
