// @polsia:user-owned — free signed-in account (option 1, William Dec 16, 2026) coverage.

// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const routeMocks = vi.hoisted(() => ({
  pro: false,
  createHostedInvoice: vi.fn(),
  claimDraftAttachments: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/business/pro-access', () => ({
  requireAccountAccess: async () => ({
    user: { id: 'user-1', name: 'Owner', email: 'owner@example.test' },
    pro: routeMocks.pro,
  }),
}));
vi.mock('@/lib/business/hosted-invoice-delivery', () => ({
  createHostedInvoice: routeMocks.createHostedInvoice,
}));
vi.mock('@/lib/business/job-attachments', () => ({
  claimDraftAttachments: routeMocks.claimDraftAttachments,
  countJobAttachmentsByInvoice: vi.fn(),
}));
vi.mock('@/lib/db', () => ({ prisma: {} }));

import { POST } from '@/app/api/invoices/route';
import {
  freeInvoiceSaveBody,
  markSaveAfterSignup,
  SAVE_AFTER_SIGNUP_STORAGE_KEY,
  takeSaveAfterSignup,
} from '@/components/custom/free-invoice-save';
import {
  freeInvoiceClientEmail,
  isFreeOfflinePaymentAllowed,
  isFreePlanInvoice,
} from '@/lib/business/free-account';
import {
  freeHostedInvoiceSaveRequestSchema,
  hostedInvoiceCreateResponseSchema,
} from '@/lib/contracts/hosted-invoice';

const draft = {
  businessName: 'Rivera Painting Co.',
  businessContact: 'rivera@example.test',
  businessAddress: 'Houston, TX',
  clientName: 'Maria Lopez',
  clientContact: 'maria@example.test',
  clientAddress: '',
  invoiceNumber: 'INV-20261217',
  issueDate: '2026-12-17',
  dueDate: '2026-12-31',
  taxRate: '0',
  notes: 'Venmo @rivera-painting',
  lineItems: [{ id: 'line-1', description: 'Interior repaint', quantity: '1', rate: '1850.00' }],
};
const options = {
  currency: 'USD' as const,
  discount: '',
  logoDataUrl: 'data:image/png;base64,AA',
  accentColor: '#ff0000',
};

function post(body: unknown) {
  return POST(
    new Request('https://paidquick.test/api/invoices', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  );
}

describe('free account helpers', () => {
  it('recognizes invoices saved by a free account', () => {
    expect(isFreePlanInvoice({ draft, plan: 'free' })).toBe(true);
    expect(isFreePlanInvoice({ draft })).toBe(false);
    expect(isFreePlanInvoice(null)).toBe(false);
    expect(isFreePlanInvoice([])).toBe(false);
  });

  it('keeps the typed contact only when it is an email', () => {
    expect(freeInvoiceClientEmail(' maria@example.test ')).toBe('maria@example.test');
    expect(freeInvoiceClientEmail('904-555-0142')).toBe('');
    expect(freeInvoiceClientEmail(undefined)).toBe('');
  });

  it('allows only a full Mark paid for free accounts', () => {
    expect(isFreeOfflinePaymentAllowed('full')).toBe(true);
    expect(isFreeOfflinePaymentAllowed('partial')).toBe(false);
    expect(isFreeOfflinePaymentAllowed(undefined)).toBe(false);
  });

  it('the save body never carries a logo, accent, template choice or deposit request', () => {
    const body = freeInvoiceSaveBody({ draft, options, paymentTermsDays: 14, language: 'es' });
    expect(body).toMatchObject({
      template: 'classic',
      clientEmail: '',
      language: 'es',
      options: { currency: 'USD', discount: '', logoDataUrl: null },
      paymentRequest: null,
      useAutomaticNumber: true,
    });
    expect(JSON.stringify(body)).not.toContain('base64');
    expect(JSON.stringify(body)).not.toContain('#ff0000');
    expect(freeHostedInvoiceSaveRequestSchema.safeParse(body).success).toBe(true);
  });

  it('the after-sign-up save flag is read once', () => {
    const store = new Map<string, string>();
    const storage = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => void store.set(key, value),
      removeItem: (key: string) => void store.delete(key),
    };
    expect(takeSaveAfterSignup(storage)).toBe(false);
    markSaveAfterSignup(storage);
    expect(store.get(SAVE_AFTER_SIGNUP_STORAGE_KEY)).toBe('1');
    expect(takeSaveAfterSignup(storage)).toBe(true);
    expect(takeSaveAfterSignup(storage)).toBe(false);
    expect(takeSaveAfterSignup(null)).toBe(false);
  });

  it('a saved free invoice may have no client email', () => {
    expect(
      hostedInvoiceCreateResponseSchema.safeParse({
        id: 'inv-1',
        hostedUrl: 'https://www.paidquickapp.com/invoice/tok',
        fileName: 'paidquick-invoice-INV-1001.pdf',
        invoiceNumber: 'INV-1001',
        clientEmail: '',
      }).success,
    ).toBe(true);
  });
});

describe('POST /api/invoices for a free account', () => {
  beforeEach(() => {
    routeMocks.pro = false;
    routeMocks.claimDraftAttachments.mockReset();
    routeMocks.createHostedInvoice.mockReset().mockResolvedValue({
      invoice: { id: 'inv-1', invoiceNumber: 'INV-1001', clientEmail: 'maria@example.test' },
      document: { fileName: 'paidquick-invoice-INV-1001.pdf' },
      hostedUrl: 'https://www.paidquickapp.com/invoice/tok',
    });
  });

  it('saves with a running number, classic template and no Pro parts', async () => {
    const response = await post({
      ...freeInvoiceSaveBody({ draft, options, paymentTermsDays: 14, language: 'en' }),
      template: 'bold',
      savedClientId: 'client-1',
      attachmentDraftId: 'draft-12345678',
    });
    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({ invoiceNumber: 'INV-1001' });
    expect(routeMocks.createHostedInvoice).toHaveBeenCalledWith(
      expect.objectContaining({
        plan: 'free',
        template: 'classic',
        savedClientId: null,
        paymentRequest: null,
        clientEmail: 'maria@example.test',
        useAutomaticNumber: true,
      }),
    );
    expect(routeMocks.claimDraftAttachments).not.toHaveBeenCalled();
  });

  it('refuses a deposit request (Pro) without saving', async () => {
    const response = await post({
      ...freeInvoiceSaveBody({ draft, options, paymentTermsDays: 14, language: 'en' }),
      paymentRequest: { kind: 'deposit', amountCents: 50000 },
    });
    expect(response.status).toBe(403);
    expect(routeMocks.createHostedInvoice).not.toHaveBeenCalled();
  });

  it('Pro accounts keep the Pro path (email required, plan pro)', async () => {
    routeMocks.pro = true;
    const missingEmail = await post(
      freeInvoiceSaveBody({ draft, options, paymentTermsDays: 14, language: 'en' }),
    );
    expect(missingEmail.status).toBe(400);
    const response = await post({
      ...freeInvoiceSaveBody({ draft, options, paymentTermsDays: 14, language: 'en' }),
      clientEmail: 'maria@example.test',
      template: 'bold',
    });
    expect(response.status).toBe(201);
    expect(routeMocks.createHostedInvoice).toHaveBeenCalledWith(
      expect.objectContaining({ plan: 'pro', template: 'bold' }),
    );
  });
});
