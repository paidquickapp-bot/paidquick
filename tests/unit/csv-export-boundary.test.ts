// @polsia:user-owned

import { describe, expect, it } from 'vitest';
import { stripReservedCsvColumns } from '@/lib/csv-export/visible-output.server';
import { createCsvExportHandlers, defineCsvSource } from '@/modules/csv-export/server';

type SyntheticRow = {
  id: string;
  amount: string;
};

const metadataColumns = [
  '__polsia_format',
  '__polsia_source',
  '__polsia_schema',
  '__polsia_scope',
  '__polsia_key',
  '__polsia_version',
] as const;

function source(id: 'invoices' | 'payments' | 'expenses') {
  return defineCsvSource<SyntheticRow, Record<string, never>>({
    id,
    label: id,
    schemaVersion: '1',
    columns: [
      {
        key: `${id === 'invoices' ? 'invoice' : id === 'payments' ? 'payment' : 'expense'}_id`,
        label: 'ID',
        kind: 'identifier',
        access: 'readonly',
        nullable: false,
        serialize: (row) => row.id,
      },
      {
        key: 'amount',
        label: 'Amount',
        kind: 'number',
        access: 'readonly',
        nullable: false,
        serialize: (row) => row.amount,
      },
    ],
    parseFilters: (raw) =>
      raw && typeof raw === 'object' && Object.keys(raw).length === 0
        ? { ok: true, value: {} }
        : { ok: false },
    authorizeColumns: async () => [
      `${id === 'invoices' ? 'invoice' : id === 'payments' ? 'payment' : 'expense'}_id`,
      'amount',
    ],
    keyOf: (row) => row.id,
    versionOf: () => '2026-01-01T00:00:00.000Z',
    readRows: async () => [{ id: `${id}-synthetic-1`, amount: '12.34' }],
  });
}

function parseHeader(csv: string): string[] {
  const [line = ''] = csv.replace(/^\uFEFF/u, '').split('\r\n', 1);
  return line.slice(1, -1).split('","');
}

async function download(sourceId: 'invoices' | 'payments' | 'expenses') {
  const handlers = createCsvExportHandlers({
    sources: [source(sourceId)],
    authorize: async () => ({ actorId: 'synthetic-user', scopeId: 'synthetic-scope' }),
    allowedOrigin: 'https://synthetic.test',
  });
  const response = await handlers.POST(
    new Request('https://synthetic.test/api/csv-export', {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: 'https://synthetic.test' },
      body: JSON.stringify({ sourceId, filters: {} }),
    }),
  );
  const result = (await response.json()) as {
    ok: true;
    data: { csv: string; records: number; filename: string };
  };
  if (sourceId === 'invoices' || sourceId === 'payments') {
    result.data.csv = stripReservedCsvColumns(result.data.csv, ',');
  }
  return result;
}

describe('CSV export serializer boundary', () => {
  it('removes transport metadata from invoice and payment downloads', async () => {
    const [invoice, payment] = await Promise.all([download('invoices'), download('payments')]);

    expect(invoice.data.filename).toBe('invoices.csv');
    expect(invoice.data.records).toBe(1);
    expect(parseHeader(invoice.data.csv)).toEqual(['invoice_id', 'amount']);
    expect(invoice.data.csv).toContain('invoices-synthetic-1');
    expect(invoice.data.csv).toContain('12.34');
    for (const column of metadataColumns) expect(invoice.data.csv).not.toContain(column);
    expect(payment.data.filename).toBe('payments.csv');
    expect(payment.data.records).toBe(1);
    expect(parseHeader(payment.data.csv)).toEqual(['payment_id', 'amount']);
    expect(payment.data.csv).toContain('payments-synthetic-1');
    expect(payment.data.csv).toContain('12.34');
    for (const column of metadataColumns) expect(payment.data.csv).not.toContain(column);
  });

  it('preserves the expense source download contract with synthetic data', async () => {
    const expense = await download('expenses');

    expect(expense.data.filename).toBe('expenses.csv');
    expect(expense.data.records).toBe(1);
    expect(parseHeader(expense.data.csv)).toEqual([...metadataColumns, 'expense_id', 'amount']);
    expect(expense.data.csv).toContain('expenses-synthetic-1');
    expect(expense.data.csv).toContain('12.34');
  });
});
