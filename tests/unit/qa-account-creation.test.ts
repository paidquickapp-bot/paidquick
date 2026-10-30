// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  pendingQaUserAccount,
  withPendingQaUserAccount,
} from '@/lib/business/qa-account-creation';

describe('pending QA account creation marker', () => {
  it('exposes an explicit label only while the server account creation callback runs', async () => {
    const account = {
      email: 'qa-user@example.invalid',
      kind: 'free_user' as const,
      createdByUserId: 'admin-1',
    };

    await withPendingQaUserAccount(account, async () => {
      expect(pendingQaUserAccount(' QA-USER@example.invalid ')).toEqual(account);
    });

    expect(pendingQaUserAccount(account.email)).toBeNull();
  });

  it('clears the temporary label if account creation fails', async () => {
    const account = {
      email: 'qa-failure@example.invalid',
      kind: 'pro_business' as const,
      createdByUserId: 'admin-1',
    };

    await expect(
      withPendingQaUserAccount(account, async () => {
        throw new Error('Synthetic creation failure');
      }),
    ).rejects.toThrow('Synthetic creation failure');

    expect(pendingQaUserAccount(account.email)).toBeNull();
  });
});
