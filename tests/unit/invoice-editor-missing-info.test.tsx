// @polsia:user-owned — missing-info message shown next to Download.
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/auth-client', () => ({
  useSession: () => ({ data: null, isPending: false }),
}));
vi.mock('@/lib/api-client', () => ({ apiFetch: vi.fn() }));

import { describeMissingInfo } from '@/components/custom/invoice-editor';
import { uiCopy } from '@/lib/i18n/ui-copy';

describe('describeMissingInfo', () => {
  it('lists what is missing in plain words, in English and Spanish', () => {
    const errors = {
      clientName: 'Enter your client name.',
      'lineItems.0.description': 'Add a description.',
      'lineItems.0.rate': 'Use a USD amount.',
    };
    expect(describeMissingInfo(errors, uiCopy('en').editor)).toBe(
      'Add your client name, an item description and a price.',
    );
    expect(describeMissingInfo(errors, uiCopy('es').editor)).toBe(
      'Agrega el nombre de tu cliente, una descripción del trabajo y un precio.',
    );
  });

  it('points to More options for date and number problems, and is empty when nothing is missing', () => {
    expect(describeMissingInfo({ dueDate: 'Choose a due date.' }, uiCopy('en').editor)).toBe(
      'Add the invoice details under More options.',
    );
    expect(describeMissingInfo({}, uiCopy('en').editor)).toBeNull();
  });
});
