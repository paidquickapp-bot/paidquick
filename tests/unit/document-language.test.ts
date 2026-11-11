import { describe, expect, it } from 'vitest';
import {
  localizeDocumentSpec,
  localizedPaymentInstructionText,
  localizedPaymentMethodLabel,
} from '@/lib/business/document-language';
import { normalizeDocumentLanguage } from '@/lib/contracts/document-language';
import { estimateEmail, invoiceEmail, invoiceReminderEmail } from '@/lib/email/templates';

describe('document-scoped language', () => {
  it('defaults unknown saved language values to English', () => {
    expect(normalizeDocumentLanguage(undefined)).toBe('en');
    expect(normalizeDocumentLanguage('es')).toBe('es');
  });

  it('localizes system labels while preserving customer line-item text and payment app names', () => {
    const document = localizeDocumentSpec(
      {
        title: 'INVOICE',
        meta: [
          { label: 'Due date', value: '2026-03-09' },
          { label: 'Payment terms', value: 'Net 15' },
        ],
        lineItems: [
          { description: '  Website copy  ', quantity: 1, unitAmountCents: 2500 },
          { description: 'Discount', quantity: 1, unitAmountCents: -500 },
        ],
        notes:
          'Thank you for your business.\nPayment method: Venmo\nSend payment directly to: @sample\nInclude invoice INV-8 in the payment note.',
        totalCents: 2000,
      },
      'es',
      'invoice',
    );

    expect(document.title).toBe('FACTURA');
    expect(document.meta).toEqual([
      { label: 'Fecha de vencimiento', value: '03/09/2026' },
      { label: 'Condiciones de pago', value: 'Neto a 15 días' },
    ]);
    expect(document.lineItems?.map(({ description }) => description)).toEqual([
      '  Website copy  ',
      'Descuento',
    ]);
    expect(document.notes).toContain('Gracias por su preferencia.');
    expect(document.notes).toContain('Método de pago: Venmo');
    expect(document.notes).toContain('Incluye la factura INV-8 en la nota del pago.');
    expect(document.footer).toContain('PaidQuick no procesa ni retiene pagos.');
    expect(
      ['Venmo', 'Cash App', 'PayPal', 'Zelle'].map((label) =>
        localizedPaymentMethodLabel(label, 'es'),
      ),
    ).toEqual(['Venmo', 'Cash App', 'PayPal', 'Zelle']);
  });

  it('localizes invoice, estimate, and reminder emails while retaining U.S. formats and links', () => {
    const invoice = invoiceEmail({
      senderName: 'PaidQuick QA Pro',
      clientName: 'QA Client',
      invoiceNumber: 'INV-QA-1',
      amountCents: 12500,
      dueDate: '2026-03-09',
      hostedUrl: 'https://www.paidquickapp.com/invoice/qa-invoice-token',
      pdfUrl: 'https://www.paidquickapp.com/api/invoices/qa-invoice-token/pdf',
      language: 'es',
      methods: [
        {
          key: 'venmo',
          label: 'Venmo',
          value: '@qa',
          actionUrl: null,
          prefillNote: 'Payment method: Venmo',
        },
      ],
    });
    const estimate = estimateEmail({
      senderName: 'PaidQuick QA Pro',
      clientName: 'QA Client',
      estimateNumber: 'EST-QA-1',
      amountCents: 12500,
      depositCents: 2500,
      reviewUrl: 'https://www.paidquickapp.com/estimate/qa-estimate-token',
      language: 'es',
    });
    const reminder = invoiceReminderEmail({
      kind: 'due',
      senderName: 'PaidQuick QA Pro',
      clientName: 'QA Client',
      invoiceNumber: 'INV-QA-1',
      amountCents: 12500,
      dueDate: '2026-03-09',
      hostedUrl: 'https://www.paidquickapp.com/invoice/qa-invoice-token',
      optOutUrl: 'https://www.paidquickapp.com/reminders/opt-out',
      subjectTemplate: 'Reminder: invoice INV-QA-1 is due 2026-03-09',
      bodyTemplate:
        'This is a friendly reminder about invoice INV-QA-1 for $125.00, due 2026-03-09.',
      language: 'es',
    });

    expect(invoice.subject).toContain('factura INV-QA-1');
    expect(invoice.text).toContain('$125.00');
    expect(invoice.text).toContain('03/09/2026');
    expect(invoice.text).toContain('PaidQuick no procesa ni retiene pagos.');
    expect(invoice.text).toContain('Venmo: @qa');
    expect(invoice.text).toContain(
      'Ver factura: https://www.paidquickapp.com/invoice/qa-invoice-token',
    );
    expect(estimate.text).toContain('cotización EST-QA-1');
    expect(estimate.text).toContain('aprobarla');
    expect(estimate.text).toContain('https://www.paidquickapp.com/estimate/qa-estimate-token');
    expect(reminder.subject).toContain('03/09/2026');
    expect(reminder.text).toContain('03/09/2026');
    expect(reminder.text).toContain('PaidQuick no procesa ni retiene pagos.');
  });
});

describe('Spanish payment option lines', () => {
  it('translates the payment method label at the start of a note line', () => {
    expect(localizedPaymentInstructionText('Check: payable to Rivera Painting', 'es')).toBe(
      'Cheque: payable to Rivera Painting',
    );
    expect(localizedPaymentInstructionText('Bank transfer: see invoice', 'es')).toBe(
      'Transferencia bancaria: see invoice',
    );
    expect(localizedPaymentInstructionText('Venmo: @rivera', 'es')).toBe('Venmo: @rivera');
    expect(localizedPaymentInstructionText('Check: payable to Rivera Painting', 'en')).toBe(
      'Check: payable to Rivera Painting',
    );
  });
});
