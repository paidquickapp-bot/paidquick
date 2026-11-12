// @polsia:user-owned — dashboard account-state copy derived from the trial status contract.

import type { TrialDashboardResponse } from '@/lib/contracts/pro-trial';

export interface AccountStateLabels {
  planPro: string;
  planFree: string;
  trialDaysLeft: (days: number) => string;
}

const ENGLISH_LABELS: AccountStateLabels = {
  planPro: 'Pro',
  planFree: 'Free',
  trialDaysLeft: (days) => `Free trial · ${days} days left`,
};

export function accountStateLabel(
  state: Pick<TrialDashboardResponse, 'trialExists' | 'active' | 'paid' | 'daysLeft'>,
  labels: AccountStateLabels = ENGLISH_LABELS,
): string {
  if (state.paid) return labels.planPro;
  if (state.trialExists && state.active) return labels.trialDaysLeft(state.daysLeft);
  return labels.planFree;
}
