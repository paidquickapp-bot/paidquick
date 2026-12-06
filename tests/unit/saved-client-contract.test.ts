// @polsia:user-owned — saved-client contract coverage.

import { describe, expect, it } from 'vitest';
import {
  savedClientCreateSchema,
  savedClientItemSchema,
  savedClientListSchema,
} from '@/lib/contracts/saved-client';

describe('saved-client contract', () => {
  it('accepts a valid name and normalizes blank optional fields', () => {
    const result = savedClientCreateSchema.safeParse({
      name: '  Acme Studio  ',
      company: ' ',
      email: '',
      phone: '  ',
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual({
        name: 'Acme Studio',
        company: null,
        email: null,
        phone: null,
        language: 'en',
      });
    }
  });

  it('rejects missing names, invalid emails, and overlong values', () => {
    expect(savedClientCreateSchema.safeParse({ name: '' }).success).toBe(false);
    expect(savedClientCreateSchema.safeParse({ name: 'Acme', email: 'not-an-email' }).success).toBe(
      false,
    );
    expect(savedClientCreateSchema.safeParse({ name: 'a'.repeat(121) }).success).toBe(false);
    expect(savedClientCreateSchema.safeParse({ name: 'Acme', phone: '1'.repeat(41) }).success).toBe(
      false,
    );
  });

  it('parses item and list response shapes', () => {
    const item = {
      id: 'client_1',
      name: 'Acme',
      company: null,
      email: 'billing@example.com',
      phone: null,
      language: 'es' as const,
      createdAt: '2026-10-04T00:00:00.000Z',
      updatedAt: '2026-10-04T00:00:00.000Z',
    };

    expect(savedClientItemSchema.parse(item)).toEqual(item);
    expect(savedClientListSchema.parse({ items: [item] })).toEqual({ items: [item] });
  });
});
