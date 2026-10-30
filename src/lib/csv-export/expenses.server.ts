// @polsia:user-owned — accountant CSV source for Pro expenses.
import 'server-only';

import { prisma } from '@/lib/db';
import { defineCsvSource } from '@/modules/csv-export/server';
import { amount, dateOnlyValue, type EmptyFilters, parseFilters } from './common.server';

type ExpenseRow = {
  id: string;
  expenseDate: Date;
  amountCents: number;
  category: string;
  note: string | null;
  receiptUrl: string | null;
  receiptFileName: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export const expenseSource = defineCsvSource<ExpenseRow, EmptyFilters>({
  id: 'expenses',
  label: 'Expenses',
  schemaVersion: '1',
  columns: [
    {
      key: 'expense_id',
      label: 'Expense ID',
      kind: 'identifier',
      access: 'readonly',
      nullable: false,
      serialize: (row) => row.id,
    },
    {
      key: 'expense_date',
      label: 'Expense date',
      kind: 'date',
      access: 'readonly',
      nullable: false,
      serialize: (row) => dateOnlyValue(row.expenseDate),
    },
    {
      key: 'amount',
      label: 'Amount',
      kind: 'number',
      access: 'readonly',
      nullable: false,
      serialize: (row) => amount(row.amountCents),
    },
    {
      key: 'category',
      label: 'Category',
      kind: 'text',
      access: 'readonly',
      nullable: false,
      serialize: (row) => row.category,
    },
    {
      key: 'note',
      label: 'Note',
      kind: 'text',
      access: 'readonly',
      nullable: true,
      serialize: (row) => row.note,
    },
    {
      key: 'receipt_url',
      label: 'Receipt URL',
      kind: 'text',
      access: 'readonly',
      nullable: true,
      serialize: (row) => row.receiptUrl,
    },
    {
      key: 'receipt_name',
      label: 'Receipt name',
      kind: 'text',
      access: 'readonly',
      nullable: true,
      serialize: (row) => row.receiptFileName,
    },
    {
      key: 'created_at',
      label: 'Created at',
      kind: 'datetime',
      access: 'readonly',
      nullable: false,
      serialize: (row) => row.createdAt.toISOString(),
    },
  ],
  parseFilters,
  authorizeColumns: async () => [
    'expense_id',
    'expense_date',
    'amount',
    'category',
    'note',
    'receipt_url',
    'receipt_name',
    'created_at',
  ],
  keyOf: (row) => row.id,
  versionOf: (row) => row.updatedAt.toISOString(),
  readRows: async ({ context, limit }) =>
    prisma.$transaction(async (transaction) => {
      await transaction.$executeRawUnsafe('SET LOCAL statement_timeout = 30000');
      return transaction.expense.findMany({
        where: { userId: context.scopeId },
        orderBy: [{ expenseDate: 'desc' }, { id: 'asc' }],
        take: limit,
        select: {
          id: true,
          expenseDate: true,
          amountCents: true,
          category: true,
          note: true,
          receiptUrl: true,
          receiptFileName: true,
          createdAt: true,
          updatedAt: true,
        },
      });
    }),
});
