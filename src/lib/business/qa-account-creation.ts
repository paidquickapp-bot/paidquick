// @polsia:user-owned — marks server-created QA users before auth hooks send mail.

export type QaUserAccountKind = 'free_user' | 'pro_business';

export interface PendingQaUserAccount {
  email: string;
  kind: QaUserAccountKind;
  createdByUserId: string;
}

const pendingQaAccounts = new Map<string, PendingQaUserAccount>();

function emailKey(email: string): string {
  return email.trim().toLowerCase();
}

export function pendingQaUserAccount(email: string): PendingQaUserAccount | null {
  return pendingQaAccounts.get(emailKey(email)) ?? null;
}

export async function withPendingQaUserAccount<T>(
  account: PendingQaUserAccount,
  createUser: () => Promise<T>,
): Promise<T> {
  const key = emailKey(account.email);
  if (pendingQaAccounts.has(key)) {
    throw new Error('A QA account with this email is already being created.');
  }

  pendingQaAccounts.set(key, account);
  try {
    return await createUser();
  } finally {
    pendingQaAccounts.delete(key);
  }
}
