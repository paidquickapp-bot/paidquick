// @polsia:user-owned — free signed-in account rules (option 1, William Dec 16, 2026).
//
// A free account saves invoices to a list with running numbers, shows who still owes it, lets the
// owner mark an invoice paid in full and share a plain read-only link from their own phone.
// Pro keeps Pay buttons, QR codes, PaidQuick emails, "I've paid" reports, deposits, partial
// payments, photos, logo/templates and automatic reminders.

/** True when a hosted invoice was saved by a free account (sourceDraft.plan === 'free'). */
export function isFreePlanInvoice(sourceDraft: unknown): boolean {
  return (
    typeof sourceDraft === 'object' &&
    sourceDraft !== null &&
    !Array.isArray(sourceDraft) &&
    (sourceDraft as { plan?: unknown }).plan === 'free'
  );
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** The client email kept on a free invoice: the typed contact when it is an email, else ''. */
export function freeInvoiceClientEmail(contact: string | null | undefined): string {
  const value = (contact ?? '').trim();
  return EMAIL_PATTERN.test(value) ? value : '';
}

/** Only a full "Mark paid" is free; partial payments stay Pro. */
export function isFreeOfflinePaymentAllowed(mode: string | undefined): boolean {
  return mode === 'full';
}

/**
 * When a free account's invoice counts as issued (D-1217-2, Dec 17, 2026). A free account hands
 * the invoice to the client itself (PDF or its own share), so a saved free invoice counts toward
 * "who still owes you" from the moment it is saved. Pro invoices still count from sentAt. This
 * only feeds status and totals; the public link still opens only after Share link sets sentAt.
 */
export function invoiceIssuedAt(invoice: {
  sentAt: Date | null;
  createdAt: Date;
  sourceDraft: unknown;
}): Date | null {
  if (invoice.sentAt) return invoice.sentAt;
  return isFreePlanInvoice(invoice.sourceDraft) ? invoice.createdAt : null;
}
