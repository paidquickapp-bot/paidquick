// @polsia:user-owned — saved-service behavior for invoice drafts.

import type { InvoiceLineDraft } from '@/lib/business/invoice';
import type { SavedInvoiceService } from '@/lib/contracts/invoice-services';

/** Apply a saved service to one draft line without mutating an existing invoice. */
export function applySavedServiceToLine(
  line: InvoiceLineDraft,
  service: SavedInvoiceService,
): InvoiceLineDraft {
  return {
    ...line,
    description: service.description,
    quantity: '1',
    rate: (service.rateCents / 100).toFixed(2),
  };
}
