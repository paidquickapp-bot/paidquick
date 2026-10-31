// @polsia:user-owned — Spanish client-facing email subjects and bodies.
import { describe, expect, it } from 'vitest';
import {
  guestInvoiceConfirmationEmail,
  guestInvoiceDeliveryEmail,
} from '@/lib/business/guest-invoice-email';
import { guestInvoiceEmailLanguage } from '@/lib/business/guest-invoice-language';
import {
  estimateEmail,
  invoiceEmail,
  invoiceReminderEmail,
  manualInvoiceReminderEmail,
  paidReceiptEmail,
} from '@/lib/email/templates';

describe('Spanish client emails', () => {
  it('sends the invoice email in Spanish', () => {
    const email = invoiceEmail({
      senderName: 'Pintura García',
      clientName: 'María',
      invoiceNumber: 'INV-1001',
      amountCents: 125_000,
      dueDate: '2026-11-15',
      paymentTermsLabel: 'Net 15',
      hostedUrl: 'https://paidquickapp.com/invoice/tok',
      pdfUrl: 'https://paidquickapp.com/api/invoices/tok/pdf',
      paymentRequest: { kind: 'deposit', amountCents: 50_000 },
      language: 'es',
    });
    expect(email.subject).toBe('Pintura García le envió la factura INV-1001');
    expect(email.text).toContain('Hola María:');
    expect(email.text).toContain('11/15/2026');
    expect(email.text).toContain('Neto a 15 días');
    expect(email.text).toContain('depósito');
    expect(email.text).toContain('Ver factura');
    expect(email.text).toContain('Descargar PDF');
  });

  it('sends the estimate (cotización) email in Spanish', () => {
    const email = estimateEmail({
      senderName: 'Pintura García',
      clientName: 'María',
      estimateNumber: 'EST-7',
      amountCents: 30_000,
      depositCents: 10_000,
      reviewUrl: 'https://paidquickapp.com/estimate/tok',
      language: 'es',
    });
    expect(email.subject).toBe('Pintura García le envió la cotización EST-7');
    expect(email.text).toContain('Revisar cotización');
  });

  it('sends automatic and manual reminders in Spanish', () => {
    const automatic = invoiceReminderEmail({
      kind: 'due',
      senderName: 'Pintura García',
      clientName: 'María',
      invoiceNumber: 'INV-1001',
      amountCents: 125_000,
      dueDate: '2026-11-15',
      hostedUrl: 'https://paidquickapp.com/invoice/tok',
      optOutUrl: 'https://paidquickapp.com/opt-out',
      subjectTemplate: 'Reminder: invoice INV-1001 is due 2026-11-15',
      bodyTemplate: '',
      language: 'es',
    });
    expect(automatic.subject).toBe('Recordatorio: la factura INV-1001 vence el 11/15/2026');
    expect(automatic.text).toContain('la factura vence hoy');

    const manual = manualInvoiceReminderEmail({
      senderName: 'Pintura García',
      clientName: 'María',
      invoiceNumber: 'INV-1001',
      remainingCents: 75_000,
      currency: 'USD',
      hostedUrl: 'https://paidquickapp.com/invoice/tok',
      language: 'es',
    });
    expect(manual.subject).toBe('Recordatorio: la factura INV-1001 tiene un saldo pendiente');
  });

  it('sends the payment receipt in Spanish and keeps English by default', () => {
    const input = {
      clientName: 'María',
      senderName: 'Pintura García',
      invoiceNumber: 'INV-1001',
      amountCents: 125_000,
      hostedUrl: 'https://paidquickapp.com/invoice/tok',
      portalUrl: 'https://paidquickapp.com/portal/p',
    };
    const spanish = paidReceiptEmail({ ...input, language: 'es' });
    expect(spanish.subject).toBe('Pago recibido de la factura INV-1001');
    expect(spanish.text).toContain('Hola María:');
    expect(spanish.text).toContain('Abrir portal de facturas');
    expect(paidReceiptEmail(input).subject).toBe('Payment received for invoice INV-1001');
  });

  it('sends the guest "email me a copy" messages in the invoice language', () => {
    const confirmation = guestInvoiceConfirmationEmail('https://paidquickapp.com/confirm', 'es');
    expect(confirmation.subject).toBe('Confirma el PDF de tu factura de PaidQuick');
    expect(confirmation.text).toContain('vence en 24 horas');
    const delivery = guestInvoiceDeliveryEmail({
      fileName: 'factura.pdf',
      pdfUrl: 'https://paidquickapp.com/pdf',
      language: 'es',
    });
    expect(delivery.subject).toBe('El PDF de tu factura de PaidQuick está listo');
    expect(delivery.text).toContain('Descargar factura.pdf');
    expect(guestInvoiceConfirmationEmail('https://x.test').subject).toBe(
      'Confirm your PaidQuick invoice PDF',
    );
  });

  it('reads the guest email language from the stored document', () => {
    expect(guestInvoiceEmailLanguage({ title: 'FACTURA' })).toBe('es');
    expect(guestInvoiceEmailLanguage({ title: 'INVOICE' })).toBe('en');
    expect(guestInvoiceEmailLanguage(null)).toBe('en');
  });
});
