// @polsia:user-owned — dashboard plan labels reflect the authenticated account state.

import { describe, expect, it } from 'vitest';
import { accountStateLabel } from '@/lib/business/account-state-label';

describe('dashboard account-state labels', () => {
  it('labels a free account accurately', () => {
    expect(accountStateLabel({ trialExists: false, active: false, paid: false, daysLeft: 0 })).toBe(
      'Free',
    );
  });

  it('shows remaining days for an active free trial', () => {
    expect(accountStateLabel({ trialExists: true, active: true, paid: false, daysLeft: 4 })).toBe(
      'Free trial · 4 days left',
    );
  });

  it('labels a paid account Pro even if a local trial record remains', () => {
    expect(accountStateLabel({ trialExists: true, active: false, paid: true, daysLeft: 0 })).toBe(
      'Pro',
    );
  });
});
