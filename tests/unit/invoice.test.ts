import { describe, expect, it } from 'vitest';
import {
  buildInvoiceDocument,
  calculateInvoiceTotals,
  effectiveInvoiceBusinessName,
  formatInvoiceMoney,
  hasMeaningfulInvoiceDraft,
  hasMeaningfulInvoiceOptions,
  type InvoiceDraft,
  invoiceNumberForRestoredDraft,
  isValidLogoDataUrl,
  MAX_LOGO_BYTES,
  PAYMENT_INSTRUCTION_TEMPLATES,
  parseInvoiceDraft,
  parseMoneyToCents,
  refreshRestoredDraftDates,
  resolvePaymentInstruction,
  serializeInvoiceDraft,
  validateInvoice,
} from '@/lib/business/invoice';

const draft: InvoiceDraft = {
  businessName: 'North Star Studio',
  businessContact: 'owner@example.com',
  businessAddress: 'Austin, TX 78701',
  clientName: 'Acme Co.',
  clientContact: 'billing@example.com',
  clientAddress: 'Dallas, TX 75201',
  invoiceNumber: 'INV-1042',
  issueDate: '2026-10-04',
  dueDate: '2026-10-18',
  taxRate: '8.25',
  notes: '',
  lineItems: [
    { id: 'one', description: 'Brand strategy', quantity: '2', rate: '125.00' },
    { id: 'two', description: 'Rush fee', quantity: '1', rate: '12.50' },
  ],
};

describe('PaidQuick invoice calculations', () => {
  it('provides editable direct-to-recipient payment instruction templates', () => {
    const templates = Object.values(PAYMENT_INSTRUCTION_TEMPLATES);

    expect(new Set(templates).size).toBe(4);
    expect(PAYMENT_INSTRUCTION_TEMPLATES.venmo).toContain('@your-venmo-username');
    expect(PAYMENT_INSTRUCTION_TEMPLATES['cash-app']).toContain('$your-cashtag');
    expect(PAYMENT_INSTRUCTION_TEMPLATES.zelle).toContain('your-email@example.com or phone number');
    expect(PAYMENT_INSTRUCTION_TEMPLATES.paypal).toContain('paypal.me/your-name');

    for (const template of templates) {
      expect(template).toContain('Send payment directly to:');
      expect(template).toContain('Include invoice [number] in the payment note.');
      expect(template).not.toContain('PaidQuick');
      expect(template).not.toContain('process');
    }
  });

  it('keeps Cash App quick-fill useful without a saved destination', () => {
    expect(resolvePaymentInstruction('cash-app', 'INV-001', null)).toBe(
      'Payment method: Cash App\nSend payment directly to: $your-cashtag\nInclude invoice INV-001 in the payment note.',
    );
    expect(resolvePaymentInstruction('cash-app', 'INV-001', '$wallis35')).toBe(
      'Payment method: Cash App\nSend payment directly to: $wallis35\nInclude invoice INV-001 in the payment note.',
    );
  });

  it('converts USD strings to integer cents', () => {
    expect(parseMoneyToCents('$1,299.5')).toBe(129950);
    expect(parseMoneyToCents('12.345')).toBeNull();
  });

  it('rounds tax to the nearest cent after summing line amounts', () => {
    expect(calculateInvoiceTotals(draft)).toEqual({
      subtotalCents: 26250,
      taxCents: 2166,
      totalCents: 28416,
      lineAmountsCents: [25000, 1250],
    });
  });

  it('rounds fractional quantities against integer-cent rates', () => {
    expect(
      calculateInvoiceTotals({
        lineItems: [
          { id: 'fractional', description: 'Hourly work', quantity: '1.25', rate: '10.01' },
          { id: 'cents', description: 'Small fee', quantity: '2.5', rate: '0.03' },
        ],
        taxRate: '0',
      }),
    ).toEqual({
      subtotalCents: 1259,
      taxCents: 0,
      totalCents: 1259,
      lineAmountsCents: [1251, 8],
    });
  });

  it('formats supported currencies without converting the entered amount', () => {
    expect(formatInvoiceMoney(1250, 'EUR')).toBe('€12.50');
    expect(formatInvoiceMoney(1250, 'GBP')).toBe('£12.50');
  });

  it('deducts a fixed discount before calculating tax', () => {
    expect(calculateInvoiceTotals(draft, { discount: '50' })).toMatchObject({
      subtotalCents: 26250,
      discountCents: 5000,
      taxableSubtotalCents: 21250,
      taxCents: 1753,
      totalCents: 23003,
    });
  });

  it('reports missing required fields and invalid date order', () => {
    const errors = validateInvoice({ ...draft, businessName: '', dueDate: '2026-10-01' });
    expect(errors.businessName).toBeUndefined();
    expect(errors.dueDate).toBe('Due date cannot be before the issue date.');
  });

  it('rejects malformed, negative, and over-subtotal discounts', () => {
    expect(
      validateInvoice(draft, { currency: 'USD', discount: '-1', logoDataUrl: null }),
    ).toHaveProperty('discount');
    expect(
      validateInvoice(draft, { currency: 'USD', discount: '12.345', logoDataUrl: null }),
    ).toHaveProperty('discount');
    expect(
      validateInvoice(draft, { currency: 'USD', discount: '300', logoDataUrl: null }),
    ).toHaveProperty('discount');
    expect(
      validateInvoice(draft, { currency: 'USD', discount: '25', logoDataUrl: null }),
    ).not.toHaveProperty('discount');
  });

  it('validates an empty list and invalid fields on every line', () => {
    const errors = validateInvoice({
      ...draft,
      lineItems: [
        { id: 'one', description: '', quantity: '0', rate: '12.345' },
        { id: 'two', description: 'Valid', quantity: 'bad', rate: '' },
      ],
    });
    expect(errors['lineItems.0.description']).toBe('Add a description.');
    expect(errors['lineItems.0.quantity']).toBe('Use a quantity above 0.');
    expect(errors['lineItems.0.rate']).toBe('Use a USD amount.');
    expect(errors['lineItems.1.quantity']).toBe('Use a quantity above 0.');
    expect(errors['lineItems.1.rate']).toBe('Use a USD amount.');
    expect(validateInvoice({ ...draft, lineItems: [] }).lineItems).toBe(
      'Add at least one line item.',
    );
  });

  it('maps the three template choices to distinct document hierarchies', () => {
    const classic = buildInvoiceDocument(draft, 'classic');
    const modern = buildInvoiceDocument(draft, 'modern');
    const minimal = buildInvoiceDocument(draft, 'minimal');
    expect(
      new Set([classic.documentSpec.title, modern.documentSpec.title, minimal.documentSpec.title])
        .size,
    ).toBe(3);
    expect(classic.fileName).toBe('paidquick-invoice-INV-1042.pdf');
    expect(modern.documentSpec.totalCents).toBe(28416);

    for (const document of [classic, modern, minimal]) {
      expect(document.documentSpec.meta).toEqual(
        expect.arrayContaining([
          {
            label: 'Bill to',
            value: 'Acme Co. | billing@example.com | Dallas, TX 75201',
          },
          {
            label: 'From',
            value: 'North Star Studio | owner@example.com | Austin, TX 78701',
          },
        ]),
      );
    }
  });

  it('round-trips a complete draft and its selected template', () => {
    const serialized = serializeInvoiceDraft(draft, 'modern');
    expect(parseInvoiceDraft(serialized)).toEqual({
      version: 1,
      draft,
      template: 'modern',
      options: { currency: 'USD', discount: '', logoDataUrl: null },
    });
    expect(parseInvoiceDraft(serialized)?.draft).toMatchObject({
      businessContact: draft.businessContact,
      businessAddress: draft.businessAddress,
      clientContact: draft.clientContact,
      clientAddress: draft.clientAddress,
    });
  });

  it('saves the invoice language only when one is given, and ignores bad values', () => {
    expect(
      parseInvoiceDraft(serializeInvoiceDraft(draft, 'classic', undefined, 'es'))?.language,
    ).toBe('es');
    expect(parseInvoiceDraft(serializeInvoiceDraft(draft, 'classic'))).not.toHaveProperty(
      'language',
    );
    const bad = JSON.parse(serializeInvoiceDraft(draft, 'classic'));
    bad.language = 'fr';
    expect(parseInvoiceDraft(JSON.stringify(bad))).not.toHaveProperty('language');
  });

  it('round-trips multiple rows and an intentionally empty draft', () => {
    const emptyDraft = { ...draft, lineItems: [] };
    expect(parseInvoiceDraft(serializeInvoiceDraft(emptyDraft, 'minimal'))).toEqual({
      version: 1,
      draft: emptyDraft,
      template: 'minimal',
      options: { currency: 'USD', discount: '', logoDataUrl: null },
    });
    expect(parseInvoiceDraft(serializeInvoiceDraft(draft, 'classic'))?.draft.lineItems).toEqual(
      draft.lineItems,
    );
  });

  it('maps every row and labels the matching subtotal in the PDF payload', () => {
    const document = buildInvoiceDocument(draft, 'classic');
    expect(document.documentSpec.lineItems).toEqual([
      { description: 'Brand strategy', quantity: 2, unitAmountCents: 12500 },
      { description: 'Rush fee', quantity: 1, unitAmountCents: 1250 },
    ]);
    expect(document.documentSpec.meta).toContainEqual({
      label: 'Due date',
      value: draft.dueDate,
    });
    expect(document.documentSpec.meta).toContainEqual({
      label: 'Payment terms',
      value: 'Custom — 14 days',
    });
    expect(document.documentSpec.notes).toContain('Subtotal: $262.50');
    expect(document.documentSpec.notes).toContain('Tax: 8.25% ($21.66)');
    expect(document.documentSpec.totalCents).toBe(document.totals.totalCents);
  });

  it('prefers an invoice business name and falls back to the account name', () => {
    expect(effectiveInvoiceBusinessName(' House ', 'Account name')).toBe('House');
    expect(effectiveInvoiceBusinessName('   ', 'Account name')).toBe('Account name');
  });

  it('uses the account fallback in the document sender line', () => {
    const document = buildInvoiceDocument(
      { ...draft, businessName: '' },
      'classic',
      null,
      undefined,
      { fallbackBusinessName: 'Account name', paymentTermsDays: 7 },
    );
    expect(document.documentSpec.meta).toContainEqual({
      label: 'From',
      value: 'Account name | owner@example.com | Austin, TX 78701',
    });
    expect(document.documentSpec.meta).toContainEqual({ label: 'Payment terms', value: 'Net 7' });
  });

  it('maps currency, discount, and logo options into the PDF payload', () => {
    const logo = `data:image/png;base64,${'A'.repeat(16)}`;
    const document = buildInvoiceDocument(draft, 'classic', null, {
      currency: 'EUR',
      discount: '25',
      logoDataUrl: logo,
    });
    expect(document.documentSpec.currency).toBe('EUR');
    expect(document.documentSpec.logoDataUrl).toBe(logo);
    expect(document.documentSpec.lineItems).toContainEqual({
      description: 'Discount',
      quantity: 1,
      unitAmountCents: -2500,
    });
    expect(document.documentSpec.notes).toContain('Discount: -€25.00');
    expect(document.documentSpec.totalCents).toBe(25709);
  });

  it('maps Pro branding separately and removes only the attribution footer', () => {
    const logo = `data:image/jpeg;base64,${'A'.repeat(16)}`;
    const document = buildInvoiceDocument(draft, 'modern', {
      invoiceAccentColor: '#7a3cff',
      logoDataUrl: logo,
      hidePaidQuickFooter: true,
    });

    expect(document.accentColor).toBe('#7A3CFF');
    expect(document.documentSpec.invoiceAccentColor).toBe('#7A3CFF');
    expect(document.documentSpec.logoDataUrl).toBe(logo);
    expect(document.documentSpec.hidePaidQuickFooter).toBe(true);
    expect(document.documentSpec.footer).toBe('Thank you for your business.');
  });

  it('keeps free invoice branding neutral and retains the PaidQuick footer', () => {
    const document = buildInvoiceDocument(draft, 'modern');
    expect(document.accentColor).toBeNull();
    expect(document.documentSpec.logoDataUrl).toBeUndefined();
    expect(document.documentSpec.footer).toBe(
      'No account required. Made with PaidQuick · paidquickapp.com',
    );
  });

  it('validates the bounded PNG/JPEG logo payload', () => {
    expect(isValidLogoDataUrl('data:image/jpeg;base64,SGVsbG8=')).toBe(true);
    expect(isValidLogoDataUrl('data:image/gif;base64,SGVsbG8=')).toBe(false);
    expect(isValidLogoDataUrl(`data:image/png;base64,${'A'.repeat(MAX_LOGO_BYTES * 2)}`)).toBe(
      false,
    );
  });

  it('normalizes missing detail, due-date, and tax fields in legacy drafts', () => {
    const legacyDraft = {
      businessName: draft.businessName,
      clientName: draft.clientName,
      invoiceNumber: draft.invoiceNumber,
      issueDate: draft.issueDate,
      notes: draft.notes,
      lineItems: draft.lineItems,
    };

    expect(
      parseInvoiceDraft(JSON.stringify({ version: 1, draft: legacyDraft, template: 'classic' })),
    ).toEqual({
      version: 1,
      draft: {
        ...legacyDraft,
        businessContact: '',
        businessAddress: '',
        clientContact: '',
        clientAddress: '',
        dueDate: '2026-10-18',
        taxRate: '0',
      },
      template: 'classic',
      options: { currency: 'USD', discount: '', logoDataUrl: null },
    });
  });

  it('leaves an empty due date when a legacy issue date is invalid', () => {
    const parsed = parseInvoiceDraft(
      JSON.stringify({
        version: 1,
        draft: { ...draft, issueDate: '2026-02-30', dueDate: undefined, taxRate: undefined },
        template: 'classic',
      }),
    );

    expect(parsed?.draft.dueDate).toBe('');
    expect(parsed?.draft.taxRate).toBe('0');
  });

  it('rejects malformed, unsupported, and incompatible stored drafts', () => {
    expect(parseInvoiceDraft('{not-json')).toBeNull();
    expect(
      parseInvoiceDraft(JSON.stringify({ version: 2, draft, template: 'classic' })),
    ).toBeNull();
    expect(
      parseInvoiceDraft(JSON.stringify({ version: 1, draft: {}, template: 'classic' })),
    ).toBeNull();
    expect(
      parseInvoiceDraft(
        JSON.stringify({
          version: 1,
          draft: { ...draft, lineItems: [{ ...draft.lineItems[0], id: '' }] },
          template: 'classic',
        }),
      ),
    ).toBeNull();
  });

  it('does not treat generated defaults as meaningful until they change', () => {
    const generatedDraft: InvoiceDraft = {
      businessName: '',
      businessContact: '',
      businessAddress: '',
      clientName: '',
      clientContact: '',
      clientAddress: '',
      invoiceNumber: 'INV-20261004',
      issueDate: '2026-10-04',
      dueDate: '2026-10-18',
      taxRate: '0',
      notes: '',
      lineItems: [{ id: 'line-1', description: '', quantity: '1', rate: '' }],
    };

    expect(hasMeaningfulInvoiceDraft(generatedDraft, 'classic', generatedDraft)).toBe(false);
    expect(
      hasMeaningfulInvoiceDraft(
        { ...generatedDraft, businessName: 'North Star Studio' },
        'classic',
        generatedDraft,
      ),
    ).toBe(true);
    expect(hasMeaningfulInvoiceDraft(generatedDraft, 'minimal', generatedDraft)).toBe(true);
  });

  it('round-trips new editor options and detects option-only drafts', () => {
    const options = {
      currency: 'CAD' as const,
      discount: '10.00',
      logoDataUrl: 'data:image/png;base64,SGVsbG8=',
    };
    const parsed = parseInvoiceDraft(serializeInvoiceDraft(draft, 'classic', options));
    expect(parsed?.options).toEqual(options);
    expect(
      hasMeaningfulInvoiceOptions(options, { currency: 'USD', discount: '', logoDataUrl: null }),
    ).toBe(true);
  });
});

describe('restored guest draft numbering', () => {
  it('gives an estimate-numbered draft a fresh invoice number when it comes back as an invoice', () => {
    expect(invoiceNumberForRestoredDraft('EST-1001', 'INV-20261120')).toBe('INV-20261120');
    expect(invoiceNumberForRestoredDraft(' est-1042 ', 'INV-20261120')).toBe('INV-20261120');
  });

  it('keeps invoice numbers the user chose', () => {
    expect(invoiceNumberForRestoredDraft('INV-1042', 'INV-20261120')).toBe('INV-1042');
    expect(invoiceNumberForRestoredDraft('2026-07', 'INV-20261120')).toBe('2026-07');
    expect(invoiceNumberForRestoredDraft('BEST-9', 'INV-20261120')).toBe('BEST-9');
  });
});

describe('restored guest draft dates', () => {
  const fresh = { issueDate: '2026-12-14', invoiceNumber: 'INV-20261214' };
  const old: InvoiceDraft = {
    ...draft,
    invoiceNumber: 'INV-20261208',
    issueDate: '2026-12-08',
    dueDate: '2026-12-22',
  };

  it('moves an older draft to today with the same terms and a fresh automatic number', () => {
    const result = refreshRestoredDraftDates(old, fresh);
    expect(result.issueDate).toBe('2026-12-14');
    expect(result.dueDate).toBe('2026-12-28');
    expect(result.invoiceNumber).toBe('INV-20261214');
    expect(result.clientName).toBe(old.clientName);
    expect(result.lineItems).toEqual(old.lineItems);
  });

  it('keeps a number the user typed', () => {
    expect(
      refreshRestoredDraftDates({ ...old, invoiceNumber: 'INV-1042' }, fresh).invoiceNumber,
    ).toBe('INV-1042');
  });

  it('keeps today and future dates as they are', () => {
    const today = { ...old, issueDate: '2026-12-14', dueDate: '2026-12-21' };
    expect(refreshRestoredDraftDates(today, fresh)).toBe(today);
    const future = { ...old, issueDate: '2026-12-20', dueDate: '2027-01-03' };
    expect(refreshRestoredDraftDates(future, fresh)).toBe(future);
  });

  it('falls back to 14-day terms when the old due date is unusable', () => {
    expect(refreshRestoredDraftDates({ ...old, dueDate: '' }, fresh).dueDate).toBe('2026-12-28');
  });
});
