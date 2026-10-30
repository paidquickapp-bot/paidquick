// @polsia:user-owned — private admin Pro upgrade campaign page.
import type { Metadata } from 'next';
import { ProUpgradeCampaign } from '@/components/custom/admin/pro-upgrade-campaign';

export const metadata: Metadata = {
  title: 'Pro upgrade campaign',
  description: 'Review consent and eligibility before sending a Pro upgrade campaign.',
};

export default function ProCampaignPage() {
  return <ProUpgradeCampaign />;
}
