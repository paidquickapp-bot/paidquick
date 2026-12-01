// @polsia:user-owned — missing-info message shown next to Download.
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/auth-client', () => ({
  useSession: () => ({ data: null, isPending: false }),
}));
vi.mock('@/lib/api-client', () => ({ apiFetch: vi.fn() }));

import {
  defaultClientName,
  describeMissingInfo,
  downloadErrors,
  missingInfoList,
  missingInfoReason,
  missingInfoShortList,
  withDefaultClientName,
} from '@/components/custom/invoice-editor';
import { uiCopy } from '@/lib/i18n/ui-copy';

describe('describeMissingInfo', () => {
  it('lists what is missing in plain words, in English and Spanish', () => {
    const errors = {
      clientName: 'Enter your client name.',
      'lineItems.0.description': 'Add a description.',
      'lineItems.0.rate': 'Use a USD amount.',
    };
    expect(describeMissingInfo(errors, uiCopy('en').editor)).toBe(
      "Add your client's name, an item description and a price.",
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

  it('gives the short list for the phone Download bar and contact-free reason codes', () => {
    const errors = { clientName: 'x', 'lineItems.0.rate': 'y' };
    expect(missingInfoList(errors, uiCopy('en').editor)).toBe("your client's name and a price");
    expect(uiCopy('es').editor.readyHint(missingInfoList(errors, uiCopy('es').editor) ?? '')).toBe(
      'Para descargar, agrega el nombre de tu cliente y un precio.',
    );
    expect(missingInfoList({}, uiCopy('en').editor)).toBeNull();
    expect(missingInfoReason(errors)).toBe('client,price');
    expect(missingInfoShortList(errors, uiCopy('es').editor)).toBe('Cliente · Precio');
    expect(missingInfoShortList({}, uiCopy('en').editor)).toBeNull();
    expect(missingInfoReason({ dueDate: 'z', 'lineItems.0.description': 'd' })).toBe(
      'description,details',
    );
  });
});

describe('one plain line for a single missing field', () => {
  it('names exactly the client name in English and Spanish', () => {
    const errors = { clientName: 'Enter your client name.' };
    expect(describeMissingInfo(errors, uiCopy('en').editor)).toBe("Add your client's name.");
    expect(describeMissingInfo(errors, uiCopy('es').editor)).toBe(
      'Agrega el nombre de tu cliente.',
    );
  });
});

describe('E12 no-block download helpers', () => {
  it('uses Client / Cliente for an empty invoice client name only', () => {
    expect(defaultClientName('en')).toBe('Client');
    expect(defaultClientName('es')).toBe('Cliente');
    expect(withDefaultClientName({ clientName: '  ' }, 'invoice', 'en').clientName).toBe('Client');
    expect(withDefaultClientName({ clientName: '' }, 'invoice', 'es').clientName).toBe('Cliente');
    expect(withDefaultClientName({ clientName: 'Ana' }, 'invoice', 'en').clientName).toBe('Ana');
    expect(withDefaultClientName({ clientName: '' }, 'estimate', 'en').clientName).toBe('');
  });

  it('drops only the client-name error for invoice downloads', () => {
    const errors = { clientName: 'x', 'lineItems.0.rate': 'y' };
    expect(downloadErrors(errors, 'invoice')).toEqual({ 'lineItems.0.rate': 'y' });
    expect(downloadErrors(errors, 'estimate')).toEqual(errors);
    expect(downloadErrors({ clientName: 'x' }, 'invoice')).toEqual({});
  });
});
