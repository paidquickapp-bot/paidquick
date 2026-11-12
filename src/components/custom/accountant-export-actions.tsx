// @polsia:user-owned — Pro accountant export controls.
'use client';

import { Download } from 'lucide-react';
import { CsvExporter } from '@/components/custom/csv-exporter';
import { useDashboardCopy } from '@/components/custom/ui-language';

export function AccountantExportActions() {
  const copy = useDashboardCopy().exports;
  return (
    <fieldset
      className="flex w-full flex-wrap gap-2 border-0 p-0 sm:w-auto"
      aria-label={copy.group}
    >
      <CsvExporter
        sourceId="invoices"
        filters={{}}
        label={
          <>
            <Download aria-hidden="true" /> {copy.invoices}
          </>
        }
        className="min-w-44 flex-1 sm:flex-none"
      />
      <CsvExporter
        sourceId="payments"
        filters={{}}
        label={
          <>
            <Download aria-hidden="true" /> {copy.payments}
          </>
        }
        className="min-w-44 flex-1 sm:flex-none"
      />
      <CsvExporter
        sourceId="expenses"
        filters={{}}
        label={
          <>
            <Download aria-hidden="true" /> {copy.expenses}
          </>
        }
        className="min-w-44 flex-1 sm:flex-none"
      />
    </fieldset>
  );
}
