// @polsia:user-owned
'use client';

import type { ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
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

function errorMessage(error: unknown): string {
  const parsed =
    error instanceof Error ? exportErrorSchema.safeParse(error.cause) : { success: false as const };
  if (parsed.success) {
    switch (parsed.data.error.code) {
      case 'NO_RESULTS':
        return 'There are no records to export yet.';
      case 'ROW_LIMIT':
      case 'BYTE_LIMIT':
        return 'Exports support up to 10,000 records and 10 MiB. Narrow the data and try again.';
      case 'UNAUTHENTICATED':
        return 'Sign in to export your records.';
      case 'FORBIDDEN':
        return 'Active Pro access is required to export records.';
    }
  }
  return 'The download failed. Please try again.';
}

export function CsvExporter({
  sourceId,
  filters,
  columns,
  delimiter = ',',
  label = 'Export CSV',
  className,
}: CsvExporterProps) {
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
      setMessage(`${result.data.records.toLocaleString('en-US')} record(s) exported.`);
      setStatus('success');
    } catch (error) {
      if (controller.signal.aborted || active.current !== controller) return;
      setMessage(errorMessage(error));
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
        {status === 'loading' ? 'Exporting…' : label}
      </Button>
      {message && (
        <p className="text-sm" role={status === 'error' ? 'alert' : 'status'}>
          {message}
        </p>
      )}
    </div>
  );
}
