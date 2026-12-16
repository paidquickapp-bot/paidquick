// @polsia:user-owned — carries the business name and email a guest typed on /invoice into /signup.
//
// Kept in sessionStorage (this tab only) so personal details never go into the URL. Read once on
// /signup, then removed. Only fills empty sign-up fields; the visitor can change anything.

export const SIGNUP_PREFILL_STORAGE_KEY = 'paidquick:signup-prefill';

export type SignupPrefill = { businessName?: string; email?: string };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_LENGTH = 120;

function clean(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed && trimmed.length <= MAX_LENGTH ? trimmed : undefined;
}

/** Business name as typed; the "email or phone" field only counts when it is an email address. */
export function buildSignupPrefill(input: {
  businessName?: string | null;
  businessContact?: string | null;
}): SignupPrefill {
  const businessName = clean(input.businessName);
  const contact = clean(input.businessContact);
  const email = contact && EMAIL_PATTERN.test(contact) ? contact.toLowerCase() : undefined;
  return { ...(businessName ? { businessName } : {}), ...(email ? { email } : {}) };
}

export function saveSignupPrefill(
  storage: Pick<Storage, 'setItem' | 'removeItem'> | null,
  prefill: SignupPrefill,
): void {
  try {
    if (!storage) return;
    if (!prefill.businessName && !prefill.email) {
      storage.removeItem(SIGNUP_PREFILL_STORAGE_KEY);
      return;
    }
    storage.setItem(SIGNUP_PREFILL_STORAGE_KEY, JSON.stringify(prefill));
  } catch {
    // Prefill is a convenience; never block the click.
  }
}

/** Reads and removes the saved prefill (one use). */
export function takeSignupPrefill(
  storage: Pick<Storage, 'getItem' | 'removeItem'> | null,
): SignupPrefill {
  try {
    if (!storage) return {};
    const raw = storage.getItem(SIGNUP_PREFILL_STORAGE_KEY);
    storage.removeItem(SIGNUP_PREFILL_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    const record = parsed as Record<string, unknown>;
    return buildSignupPrefill({
      businessName: typeof record.businessName === 'string' ? record.businessName : null,
      businessContact: typeof record.email === 'string' ? record.email : null,
    });
  } catch {
    return {};
  }
}

/**
 * One-step sign-up (William, Dec 15, 2026): the form asks only for email + password, but the
 * auth library needs a display name. Use the business name typed on the invoice when there is
 * one, otherwise the part of the email before "@". The owner can change it later in Profile.
 */
export function deriveAccountName(input: { businessName?: string | null; email: string }): string {
  const business = clean(input.businessName);
  if (business) return business;
  const local = input.email.trim().split('@')[0]?.trim() ?? '';
  return local.slice(0, MAX_LENGTH) || 'PaidQuick user';
}
