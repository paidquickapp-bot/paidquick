// @polsia:user-owned
'use client';

import type { ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import { useDashboardCopy, useUiLanguage } from '@/components/custom/ui-language';
import { Button } from '@/components/ui/button';
import { type DashboardCopy, dashboardLocale } from '@/lib/i18n/dashboard-copy';
import { type CsvDelimiter, exportErrorSchema } from '@/modules/csv-export/contracts';
import { requestCsvExport, saveCsvFile } from '@/modules/csv-export/download';

export interface CsvExporterProps {
  sourceId: string;
  filters: unknown;
  columns?: string[];
  delimiter?: CsvDelimiter;
  label?: ReactNode;
  className?: string;
}

function errorMessage(error: unknown, copy: DashboardCopy['exports']): string {
  const parsed =
    error instanceof Error ? exportErrorSchema.safeParse(error.cause) : { success: false as const };
  if (parsed.success) {
    switch (parsed.data.error.code) {
      case 'NO_RESULTS':
        return copy.noResults;
      case 'ROW_LIMIT':
      case 'BYTE_LIMIT':
        return copy.tooLarge;
      case 'UNAUTHENTICATED':
        return copy.signIn;
      case 'FORBIDDEN':
        return copy.proRequired;
    }
  }
  return copy.failed;
}

export function CsvExporter({
  sourceId,
  filters,
  columns,
  delimiter = ',',
  label,
  className,
}: CsvExporterProps) {
  const { language } = useUiLanguage();
  const copy = useDashboardCopy().exports;
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const active = useRef<AbortController | null>(null);
  const requestKey = JSON.stringify({ sourceId, filters, columns, delimiter });

  useEffect(() => {
    // Changing active filters/source invalidates an outstanding export.
    if (requestKey) {
      setStatus('idle');
      setMessage('');
    }
    return () => {
      active.current?.abort();
      active.current = null;
    };
  }, [requestKey]);

  async function download() {
    if (active.current) return;
    const controller = new AbortController();
    active.current = controller;
    setStatus('loading');
    setMessage('');
    try {
      const result = await requestCsvExport(
        { sourceId, filters, columns, delimiter },
        controller.signal,
      );
      if (controller.signal.aborted || active.current !== controller) return;
      saveCsvFile(result.data.csv, result.data.filename);
      setMessage(copy.exported(result.data.records.toLocaleString(dashboardLocale(language))));
      setStatus('success');
    } catch (error) {
      if (controller.signal.aborted || active.current !== controller) return;
      setMessage(errorMessage(error, copy));
      setStatus('error');
    } finally {
      if (active.current === controller) active.current = null;
    }
  }

  return (
    <div className={`space-y-2 ${className ?? ''}`}>
      <Button
        type="button"
        className="w-full sm:w-auto"
        disabled={status === 'loading'}
        onClick={download}
        aria-busy={status === 'loading'}
      >
        {status === 'loading' ? copy.exporting : (label ?? copy.defaultLabel)}
      </Button>
      {message && (
        <p className="text-sm" role={status === 'error' ? 'alert' : 'status'}>
          {message}
        </p>
      )}
    </div>
  );
}
