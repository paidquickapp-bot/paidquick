// @polsia:user-owned — FAQ shown under the free invoice tool (/invoice) and used for its FAQPage data.

/** English FAQ, also used for the page's FAQPage structured data. */
export const INVOICE_PAGE_FAQ_EN: { question: string; answer: string }[] = [
  {
    question: 'Is this invoice maker really free?',
    answer:
      'Yes. You can make unlimited invoices and download every PDF free, with no signup and no account. PaidQuick adds no fees; your payment app may have its own.',
  },
  {
    question: 'What should an invoice include?',
    answer:
      'Your business name and contact details, the client name, an invoice number, the issue date and due date, each service or material on its own line with quantity and price, the total, and how the client can pay you.',
  },
  {
    question: 'How should I number my invoices?',
    answer:
      'Use one running sequence, such as INV-001, INV-002, or a year prefix such as 2026-001. Never reuse a number you already sent, and do not restart the count for each client.',
  },
  {
    question: 'Can I make the invoice in Spanish?',
    answer:
      'Yes. Switch the invoice language to Spanish and the invoice labels change (Factura, Total, Fecha de vencimiento). The descriptions you type stay as you wrote them. After you switch the language, you can tap "Translate my descriptions" (free, 3 times a day) and check the result before you download.',
  },
  {
    question: 'How does my client pay me?',
    answer:
      'Add your Venmo, Cash App, Zelle or PayPal details in the payment section and they print on the PDF. Your client pays you directly; PaidQuick never processes or holds the money. One-tap Pay Now buttons and invoice links are part of PaidQuick Pro.',
  },
  {
    question: 'How do I show a deposit the client already paid?',
    answer:
      'On the free invoice, write the job total, the deposit received (with the date) and the balance in the payment notes, and bill the line at the balance. With PaidQuick Pro you can record the deposit and the balance updates for you.',
  },
];
