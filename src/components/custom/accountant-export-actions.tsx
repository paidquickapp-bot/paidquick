// @polsia:user-owned — Pro accountant export controls.
'use client';

import { Download } from 'lucide-react';
import { CsvExporter } from '@/components/custom/csv-exporter';

export function AccountantExportActions() {
  return (
    <fieldset
      className="flex w-full flex-wrap gap-2 border-0 p-0 sm:w-auto"
      aria-label="Accountant exports"
    >
      <CsvExporter
        sourceId="invoices"
        filters={{}}
        label={
          <>
            <Download aria-hidden="true" /> Export invoices CSV
          </>
        }
        className="min-w-44 flex-1 sm:flex-none"
      />
      <CsvExporter
        sourceId="payments"
        filters={{}}
        label={
          <>
            <Download aria-hidden="true" /> Export payments CSV
          </>
        }
        className="min-w-44 flex-1 sm:flex-none"
      />
      <CsvExporter
        sourceId="expenses"
        filters={{}}
        label={
          <>
            <Download aria-hidden="true" /> Export expenses CSV
          </>
        }
        className="min-w-44 flex-1 sm:flex-none"
      />
    </fieldset>
  );
}
