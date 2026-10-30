// @polsia:user-owned — Pro expense ledger data boundary.
import 'server-only';

import { NextResponse } from 'next/server';
import {
  deleteExpenseReceipt,
  ReceiptStorageError,
  uploadExpenseReceipt,
} from '@/lib/business/expense-receipts';
import { requireProAccess } from '@/lib/business/pro-access';
import {
  expenseCreateSchema,
  expenseDeleteSchema,
  expenseItemSchema,
  expenseListSchema,
  expenseUpdateSchema,
} from '@/lib/contracts/expenses';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';
const EXPENSE_LIMIT = 500;

function fieldErrors(error: {
  flatten: () => { fieldErrors: Record<string, string[] | undefined> };
}) {
  const errors: Record<string, string> = {};
  for (const [field, messages] of Object.entries(error.flatten().fieldErrors)) {
    const message = messages?.[0];
    if (message) errors[field] = message;
  }
  return errors;
}

function expenseItem(row: {
  id: string;
  expenseDate: Date;
  amountCents: number;
  category: string;
  note: string | null;
  receiptUrl: string | null;
  receiptFileName: string | null;
  createdAt: Date;
  updatedAt: Date;
}) {
  return expenseItemSchema.parse({
    id: row.id,
    expenseDate: row.expenseDate.toISOString().slice(0, 10),
    amountCents: row.amountCents,
    category: row.category,
    note: row.note,
    receiptUrl: row.receiptUrl,
    receiptFileName: row.receiptFileName,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  });
}

function receiptFailure(error: ReceiptStorageError) {
  return NextResponse.json(
    { error: { code: error.code, message: error.message } },
    { status: error.status },
  );
}

async function requestJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  let user: Awaited<ReturnType<typeof requireProAccess>>;
  try {
    user = await requireProAccess(request);
  } catch (response) {
    return response as Response;
  }
  try {
    const rows = await prisma.expense.findMany({
      where: { userId: user.id },
      orderBy: [{ expenseDate: 'desc' }, { id: 'asc' }],
      take: EXPENSE_LIMIT,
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
    return NextResponse.json(expenseListSchema.parse({ items: rows.map(expenseItem) }));
  } catch {
    return NextResponse.json(
      { error: 'Expense data is temporarily unavailable.' },
      { status: 503 },
    );
  }
}

export async function POST(request: Request) {
  let user: Awaited<ReturnType<typeof requireProAccess>>;
  try {
    user = await requireProAccess(request);
  } catch (response) {
    return response as Response;
  }
  const parsed = expenseCreateSchema.safeParse(await requestJson(request));
  if (!parsed.success)
    return NextResponse.json({ errors: fieldErrors(parsed.error) }, { status: 400 });

  let uploaded: { url: string; key: string } | null = null;
  try {
    if (parsed.data.receipt) uploaded = await uploadExpenseReceipt(parsed.data.receipt);
    const row = await prisma.expense.create({
      data: {
        userId: user.id,
        expenseDate: new Date(`${parsed.data.expenseDate}T00:00:00.000Z`),
        amountCents: parsed.data.amountCents,
        category: parsed.data.category,
        note: parsed.data.note ?? null,
        receiptUrl: uploaded?.url ?? null,
        receiptKey: uploaded?.key ?? null,
        receiptFileName: parsed.data.receipt?.fileName ?? null,
      },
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
    return NextResponse.json(expenseItem(row), { status: 201 });
  } catch (error) {
    if (uploaded) await deleteExpenseReceipt(uploaded.key);
    if (error instanceof ReceiptStorageError) return receiptFailure(error);
    return NextResponse.json({ error: 'The expense could not be saved.' }, { status: 503 });
  }
}

export async function PATCH(request: Request) {
  let user: Awaited<ReturnType<typeof requireProAccess>>;
  try {
    user = await requireProAccess(request);
  } catch (response) {
    return response as Response;
  }
  const parsed = expenseUpdateSchema.safeParse(await requestJson(request));
  if (!parsed.success)
    return NextResponse.json({ errors: fieldErrors(parsed.error) }, { status: 400 });

  let uploaded: { url: string; key: string } | null = null;
  try {
    const existing = await prisma.expense.findFirst({
      where: { id: parsed.data.id, userId: user.id },
      select: { receiptKey: true },
    });
    if (!existing) return NextResponse.json({ error: 'Expense not found.' }, { status: 404 });

    if (parsed.data.receipt) uploaded = await uploadExpenseReceipt(parsed.data.receipt);
    const shouldRemoveReceipt = parsed.data.removeReceipt === true || parsed.data.receipt === null;
    const row = await prisma.expense.update({
      where: { id: parsed.data.id },
      data: {
        ...(parsed.data.expenseDate !== undefined
          ? { expenseDate: new Date(`${parsed.data.expenseDate}T00:00:00.000Z`) }
          : {}),
        ...(parsed.data.amountCents !== undefined ? { amountCents: parsed.data.amountCents } : {}),
        ...(parsed.data.category !== undefined ? { category: parsed.data.category } : {}),
        ...(parsed.data.note !== undefined ? { note: parsed.data.note } : {}),
        ...(uploaded
          ? {
              receiptUrl: uploaded.url,
              receiptKey: uploaded.key,
              receiptFileName: parsed.data.receipt?.fileName,
            }
          : shouldRemoveReceipt
            ? { receiptUrl: null, receiptKey: null, receiptFileName: null }
            : {}),
      },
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
    if (existing.receiptKey && (uploaded || shouldRemoveReceipt)) {
      await deleteExpenseReceipt(existing.receiptKey);
    }
    return NextResponse.json(expenseItem(row));
  } catch (error) {
    if (uploaded) await deleteExpenseReceipt(uploaded.key);
    if (error instanceof ReceiptStorageError) return receiptFailure(error);
    return NextResponse.json({ error: 'The expense could not be updated.' }, { status: 503 });
  }
}

export async function DELETE(request: Request) {
  let user: Awaited<ReturnType<typeof requireProAccess>>;
  try {
    user = await requireProAccess(request);
  } catch (response) {
    return response as Response;
  }
  const parsed = expenseDeleteSchema.safeParse(await requestJson(request));
  if (!parsed.success)
    return NextResponse.json({ errors: fieldErrors(parsed.error) }, { status: 400 });
  try {
    const existing = await prisma.expense.findFirst({
      where: { id: parsed.data.id, userId: user.id },
      select: { receiptKey: true },
    });
    if (!existing) return NextResponse.json({ error: 'Expense not found.' }, { status: 404 });
    await prisma.expense.delete({ where: { id: parsed.data.id } });
    await deleteExpenseReceipt(existing.receiptKey);
    return new Response(null, { status: 204 });
  } catch {
    return NextResponse.json({ error: 'The expense could not be deleted.' }, { status: 503 });
  }
}
