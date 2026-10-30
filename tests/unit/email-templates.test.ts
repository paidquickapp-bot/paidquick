import { describe, expect, it } from 'vitest';
import {
  estimateEmail,
  invoiceEmail,
  invoiceReminderEmail,
  passwordResetEmail,
  verificationEmail,
  welcomeEmail,
} from '@/lib/email/templates';
import {
  guestInvoiceConfirmationEmail,
  guestInvoiceDeliveryEmail,
} from '@/lib/business/guest-invoice-email';

describe('PaidQuick email templates', () => {
  it('communicates the 24-hour guest PDF confirmation window and recovery path', () => {
    const email = guestInvoiceConfirmationEmail(
      'https://www.paidquickapp.com/api/guest-invoice/confirm?token=one&request=two',
    );

    expect(email.html).toContain('This confirmation link expires in 24 hours');
    expect(email.html).toContain('recovery button on the confirmation page');
    expect(email.text).toContain('This confirmation link expires in 24 hours');
    expect(email.text).toContain('Confirm email and send PDF: https://www.paidquickapp.com/api/guest-invoice/confirm?token=one&request=two');
  });

  it('keeps guest invoice confirmation URLs canonical and intact in both email formats', () => {
    const confirmationUrl =
      'https://www.paidquickapp.com/api/guest-invoice/confirm?token=token_A-123&request=request_Z-456';
    const email = guestInvoiceConfirmationEmail(confirmationUrl);
    const delivery = guestInvoiceDeliveryEmail({
      fileName: 'paidquick-invoice.pdf',
      pdfUrl: 'https://www.paidquickapp.com/api/guest-invoice/pdf?token=token_A-123',
    });

    expect(email.subject).toBe('Confirm your PaidQuick invoice PDF');
    expect(email.html).toContain(
      'href="https://www.paidquickapp.com/api/guest-invoice/confirm?token=token_A-123&amp;request=request_Z-456"',
    );
    expect(email.text).toContain(`Confirm email and send PDF: ${confirmationUrl}`);
    expect(delivery.subject).toBe('Your PaidQuick invoice PDF is ready');
    expect(delivery.html).toContain(
      'href="https://www.paidquickapp.com/api/guest-invoice/pdf?token=token_A-123"',
    );
    expect(delivery.text).toContain(
      'Download paidquick-invoice.pdf: https://www.paidquickapp.com/api/guest-invoice/pdf?token=token_A-123',
    );
    expect(delivery).not.toHaveProperty('attachments');
  });

  it('renders the exact welcome subject and branded content', () => {
    const email = welcomeEmail({ name: 'Ada', ctaUrl: 'https://www.paidquickapp.com/invoice' });

    expect(email.subject).toBe('Welcome to PaidQuick!');
    expect(email.html).toContain('Welcome to PaidQuick, Ada!');
    expect(email.html).toContain('Open PaidQuick');
    expect(email.html).toContain('You received this because you created a PaidQuick account.');
    expect(email.text).toContain('Welcome to PaidQuick, Ada!');
    expect(email.text).toContain('Open PaidQuick: https://www.paidquickapp.com/invoice');
    expect(email.text).toContain('PaidQuick home: https://www.paidquickapp.com/');
    expect(email.text).not.toContain('https://paidquickapp.com/');
  });

  it('escapes the absolute verification CTA and mirrors footer links in text', () => {
    const email = verificationEmail({
      name: 'Ada & Co.',
      verificationUrl: 'https://www.paidquickapp.com/api/auth/verify?token=abc&next="home"',
    });

    expect(email.subject).toBe('Verify your PaidQuick email');
    expect(email.html).toContain('Verify your PaidQuick email, Ada &amp; Co.');
    expect(email.html).toContain(
      'href="https://www.paidquickapp.com/api/auth/verify?token=abc&amp;next=&quot;home&quot;"',
    );
    expect(email.html).toContain('https://www.paidquickapp.com/privacy');
    expect(email.html).toContain('https://www.paidquickapp.com/terms');
    expect(email.text).toContain(
      'Verify email address: https://www.paidquickapp.com/api/auth/verify?token=abc&next="home"',
    );
    expect(email.text).toContain('Privacy: https://www.paidquickapp.com/privacy');
    expect(email.text).toContain('Terms: https://www.paidquickapp.com/terms');
  });

  it('renders a single-use, one-hour PaidQuick reset message in both formats', () => {
    const email = passwordResetEmail({
      name: 'Ada',
      resetUrl: 'https://www.paidquickapp.com/reset-password/opaque-token',
    });

    expect(email.subject).toBe('Reset your PaidQuick password');
    expect(email.html).toContain('Reset your PaidQuick password');
    expect(email.html).toContain('This link expires in one hour and can be used only once.');
    expect(email.html).toContain('href="https://www.paidquickapp.com/reset-password/opaque-token"');
    expect(email.text).toContain(
      'Reset your PaidQuick password: https://www.paidquickapp.com/reset-password/opaque-token',
    );
    expect(email.text).toContain('This link expires in one hour and can be used only once.');
  });

  it('renders a professional hosted invoice email with matching HTML and text details', () => {
    const email = invoiceEmail({
      senderName: 'Ada & Co.',
      clientName: 'Acme <Billing>',
      invoiceNumber: 'INV-1042',
      amountCents: 28416,
      dueDate: '2026-10-18',
      hostedUrl: 'https://www.paidquickapp.com/invoice/opaque-token',
      pdfUrl: 'https://www.paidquickapp.com/api/invoices/opaque-token/pdf?download=1&format=pdf',
    });

    expect(email.subject).toBe('Ada & Co. sent invoice INV-1042');
    expect(email.html).toContain('Ada &amp; Co. sent you an invoice');
    expect(email.html).toContain('Acme &lt;Billing&gt;');
    expect(email.html).toContain('$284.16');
    expect(email.html).toContain('2026-10-18');
    expect(email.html).toContain('href="https://www.paidquickapp.com/invoice/opaque-token"');
    expect(email.html).toContain(
      'href="https://www.paidquickapp.com/api/invoices/opaque-token/pdf?download=1&amp;format=pdf"',
    );
    expect(email.text).toContain('Ada & Co. sent you an invoice');
    expect(email.text).toContain('Acme <Billing>');
    expect(email.text).toContain('$284.16');
    expect(email.text).toContain('2026-10-18');
    expect(email.text).toContain('View invoice: https://www.paidquickapp.com/invoice/opaque-token');
    expect(email.text).toContain(
      'Download PDF: https://www.paidquickapp.com/api/invoices/opaque-token/pdf?download=1&format=pdf',
    );
  });

  it('keeps estimate delivery as a review-link email without a PDF attachment', () => {
    const email = estimateEmail({
      senderName: 'Ada',
      clientName: 'Acme',
      estimateNumber: 'EST-1042',
      amountCents: 28416,
      depositCents: null,
      reviewUrl: 'https://www.paidquickapp.com/estimate/opaque-token',
    });

    expect(email.subject).toBe('Ada sent estimate EST-1042');
    expect(email.html).toContain(
      'href="https://www.paidquickapp.com/estimate/opaque-token"',
    );
    expect(email.text).toContain(
      'Review estimate: https://www.paidquickapp.com/estimate/opaque-token',
    );
    expect(email.text).not.toContain('Download PDF');
    expect(email).not.toHaveProperty('attachments');
  });

  it('includes enabled payment details and keeps instruction CTAs on the hosted invoice', () => {
    const email = invoiceEmail({
      senderName: 'Ada',
      clientName: 'Acme',
      invoiceNumber: 'INV-1043',
      amountCents: 12500,
      dueDate: '2026-10-20',
      hostedUrl: 'https://www.paidquickapp.com/invoice/opaque-token',
      pdfUrl: 'https://www.paidquickapp.com/api/invoices/opaque-token/pdf',
      methods: [
        {
          key: 'stripePaymentLink',
          label: 'Stripe Payment Link',
          value: 'https://buy.example.test/invoice?amount=125.00&ref=INV-1043',
          actionUrl: 'https://buy.example.test/invoice?amount=125.00&ref=INV-1043',
          prefillNote: 'This saved link opens unchanged.',
        },
        {
          key: 'bankTransfer',
          label: 'Bank transfer',
          value: 'Account ending 1234; use INV-1043 as the reference.',
          actionUrl: null,
          prefillNote: 'Follow the sender’s bank-transfer instructions.',
        },
        {
          key: 'check',
          label: 'Check',
          value: '   ',
          actionUrl: null,
          prefillNote: 'This disabled method should not be shown.',
        },
      ],
    });

    expect(email.html).toContain(
      'Stripe Payment Link: https://buy.example.test/invoice?amount=125.00&amp;ref=INV-1043',
    );
    expect(email.html).toContain(
      'Bank transfer: Account ending 1234; use INV-1043 as the reference.',
    );
    expect(email.html).toContain(
      'href="https://buy.example.test/invoice?amount=125.00&amp;ref=INV-1043"',
    );
    expect(email.html).toContain(
      'href="https://www.paidquickapp.com/invoice/opaque-token#payment-method-bankTransfer"',
    );
    expect(email.html).not.toContain(
      'href="Account ending 1234; use INV-1043 as the reference."',
    );
    expect(email.html).not.toContain('This disabled method should not be shown.');
    expect(email.text).toContain(
      'Stripe Payment Link: https://buy.example.test/invoice?amount=125.00&ref=INV-1043',
    );
    expect(email.text).toContain(
      'Bank transfer: Account ending 1234; use INV-1043 as the reference.',
    );
    expect(email.text).toContain(
      'Pay with Stripe Payment Link: https://buy.example.test/invoice?amount=125.00&ref=INV-1043',
    );
    expect(email.text).toContain(
      'View Bank transfer instructions: https://www.paidquickapp.com/invoice/opaque-token#payment-method-bankTransfer',
    );
    expect(email.text).toContain(
      'Review the invoice using the secure hosted link below. Pay through the sender’s chosen provider or instructions, then use “I’ve paid” on the hosted invoice so the sender can confirm it. PaidQuick does not process or verify external payments.',
    );
    expect(email.text).toContain(
      'View invoice: https://www.paidquickapp.com/invoice/opaque-token',
    );
    expect(email.text).toContain(
      'Download PDF: https://www.paidquickapp.com/api/invoices/opaque-token/pdf',
    );
  });

  it('uses the resolved Cash App destination and amount-aware CTA', () => {
    const email = invoiceEmail({
      senderName: 'House',
      clientName: 'NoNi',
      invoiceNumber: 'INV-001',
      amountCents: 43400,
      paymentAmountCents: 43400,
      currency: 'USD',
      dueDate: '2026-10-21',
      paymentTermsLabel: 'Net 15',
      hostedUrl: 'https://www.paidquickapp.com/invoice/token',
      pdfUrl: 'https://www.paidquickapp.com/api/invoices/token/pdf',
      methods: [
        {
          key: 'cashApp',
          label: 'Cash App',
          value: '$wallis35',
          actionUrl: 'https://cash.app/$wallis35/434',
          prefillNote: 'Open the saved destination.',
        },
      ],
    });

    expect(email.html).toContain('Pay $434 with Cash App');
    expect(email.html).toContain('Net 15');
    expect(email.html).toContain('Use invoice INV-001 in the payment note.');
    expect(email.html).toContain('href="https://cash.app/$wallis35/434"');
    expect(email.text).toContain(
      'Pay $434 with Cash App: https://cash.app/$wallis35/434',
    );
    expect(email.text).toContain('Net 15');
    expect(email.text).toContain('Use invoice INV-001 in the payment note.');
    expect(email.html).not.toContain('#payment-method-cashApp');
  });

  it('renders a configurable reminder with safe escaping, CTA, and plain text', () => {
    const email = invoiceReminderEmail({
      kind: 'overdue_7',
      senderName: 'Ada & Co.',
      clientName: 'Acme <Billing>',
      invoiceNumber: 'INV-1042',
      amountCents: 28416,
      dueDate: '2026-10-18',
      hostedUrl: 'https://www.paidquickapp.com/invoice/opaque-token?a=1&b=2',
      optOutUrl: 'https://www.paidquickapp.com/api/invoice-reminders/opt-out?token=opaque-token',
      subjectTemplate: 'Follow-up for {{invoiceNumber}}',
      bodyTemplate: 'Hello {{clientName}}\nPlease review {{amount}}.',
    });

    expect(email.subject).toBe('Follow-up for {{invoiceNumber}}');
    expect(email.html).toContain('This invoice is 7 days overdue.');
    expect(email.html).toContain('Acme &lt;Billing&gt;');
    expect(email.html).toContain('current remaining balance of $284.16');
    expect(email.html).toContain(
      'href="https://www.paidquickapp.com/invoice/opaque-token?a=1&amp;b=2"',
    );
    expect(email.html).toContain('max-width:560px');
    expect(email.html).toContain(
      'href="https://www.paidquickapp.com/api/invoice-reminders/opt-out?token=opaque-token"',
    );
    expect(email.subject).toBe('Follow-up for {{invoiceNumber}}');
    expect(email.text).toContain(
      'View hosted invoice: https://www.paidquickapp.com/invoice/opaque-token?a=1&b=2',
    );
    expect(email.text).toContain(
      'Unsubscribe from automatic reminders for this invoice: https://www.paidquickapp.com/api/invoice-reminders/opt-out?token=opaque-token',
    );
  });

  it('keeps each reminder status line timing-specific', () => {
    const kinds = ['before_due_3', 'due', 'overdue_3', 'overdue_7', 'overdue_14'] as const;
    const lines = kinds.map(
      (kind) =>
        invoiceReminderEmail({
          kind,
          senderName: 'Sender',
          clientName: 'Client',
          invoiceNumber: 'INV-1',
          amountCents: 100,
          dueDate: '2026-10-18',
          hostedUrl: 'https://www.paidquickapp.com/invoice/token',
          optOutUrl: 'https://www.paidquickapp.com/api/invoice-reminders/opt-out?token=token',
          subjectTemplate: 'Reminder',
          bodyTemplate: 'Please review.',
        }).text,
    );
    expect(lines[0]).toContain('due in 3 days');
    expect(lines[1]).toContain('due today');
    expect(lines[2]).toContain('3 days overdue');
    expect(lines[3]).toContain('7 days overdue');
    expect(lines[4]).toContain('14 days overdue');
  });
});
