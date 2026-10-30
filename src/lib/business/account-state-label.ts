// @polsia:user-owned — dashboard account-state copy derived from the trial status contract.

import type { TrialDashboardResponse } from '@/lib/contracts/pro-trial';

export function accountStateLabel(
  state: Pick<TrialDashboardResponse, 'trialExists' | 'active' | 'paid' | 'daysLeft'>,
): string {
  if (state.paid) return 'Pro';
  if (state.trialExists && state.active) return `Free trial · ${state.daysLeft} days left`;
  return 'Free';
}
