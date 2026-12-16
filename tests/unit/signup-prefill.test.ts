// @polsia:user-owned — invoice -> sign-up prefill (sessionStorage, never the URL).
import { describe, expect, it } from 'vitest';
import {
  buildSignupPrefill,
  deriveAccountName,
  SIGNUP_PREFILL_STORAGE_KEY,
  saveSignupPrefill,
  takeSignupPrefill,
} from '@/lib/business/signup-prefill';

function memoryStorage() {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  };
}

describe('signup prefill', () => {
  it('keeps the business name and only an email-shaped contact', () => {
    expect(
      buildSignupPrefill({
        businessName: ' Rivera Painting Co. ',
        businessContact: 'Maria@Rivera.test',
      }),
    ).toEqual({
      businessName: 'Rivera Painting Co.',
      email: 'maria@rivera.test',
    });
    expect(buildSignupPrefill({ businessName: '', businessContact: '904-555-0100' })).toEqual({});
  });

  it('saves once and is removed after it is read', () => {
    const storage = memoryStorage();
    saveSignupPrefill(storage, { businessName: 'Rivera Painting Co.', email: 'maria@rivera.test' });
    expect(takeSignupPrefill(storage)).toEqual({
      businessName: 'Rivera Painting Co.',
      email: 'maria@rivera.test',
    });
    expect(storage.data.has(SIGNUP_PREFILL_STORAGE_KEY)).toBe(false);
    expect(takeSignupPrefill(storage)).toEqual({});
  });

  it('ignores broken or missing storage', () => {
    const storage = memoryStorage();
    storage.setItem(SIGNUP_PREFILL_STORAGE_KEY, '{not json');
    expect(takeSignupPrefill(storage)).toEqual({});
    expect(takeSignupPrefill(null)).toEqual({});
  });
});

describe('deriveAccountName (one-step sign-up)', () => {
  it('uses the business name typed on the invoice', () => {
    expect(deriveAccountName({ businessName: '  Rivera Painting Co. ', email: 'a@b.com' })).toBe(
      'Rivera Painting Co.',
    );
  });

  it('falls back to the part of the email before @', () => {
    expect(deriveAccountName({ businessName: '', email: 'maria.lawn@example.com' })).toBe(
      'maria.lawn',
    );
    expect(deriveAccountName({ email: ' joe@x.co ' })).toBe('joe');
  });

  it('never returns an empty name', () => {
    expect(deriveAccountName({ email: '@example.com' })).toBe('PaidQuick user');
    expect(deriveAccountName({ email: '' })).toBe('PaidQuick user');
  });
});
