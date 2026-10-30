// @polsia:user-owned — client island for the Pro income and expense dashboard.

'use client';

import { LoaderCircle, Pencil, RefreshCw, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { type FieldErrors, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { apiFetch } from '@/lib/api-client';
import {
  type ExpenseItem,
  expenseCreateSchema,
  expenseItemSchema,
  expenseListSchema,
} from '@/lib/contracts/expenses';
import {
  type IncomeDashboardResponse,
  incomeResponseSchema,
  incomeSettingsResponseSchema,
} from '@/lib/contracts/income';
import { applyServerErrors } from '@/lib/forms';

const categories = ['Software', 'Office', 'Travel', 'Contractors', 'Marketing', 'Other'];
const MAX_RECEIPT_BYTES = 8 * 1024 * 1024;
type ExpenseFormValues = {
  expenseDate: string;
  amountCents: string;
  category: string;
  note: string;
  receipt: string;
};

function money(cents: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);
}

function todayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' }).format(
    new Date(`${value}T00:00:00.000Z`),
  );
}

function parseAmount(value: string): number | null {
  const normalized = value.replace(/[$,\s]/g, '');
  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) return null;
  const cents = Math.round(Number(normalized) * 100);
  return Number.isSafeInteger(cents) && cents > 0 ? cents : null;
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== 'string') {
        reject(new Error('Receipt data could not be read.'));
        return;
      }
      resolve(result.split(',')[1] ?? '');
    };
    reader.onerror = () => reject(new Error('Receipt data could not be read.'));
    reader.readAsDataURL(file);
  });
}

function apiErrorMessage(error: unknown): string | null {
  if (!(error instanceof Error) || !error.cause || typeof error.cause !== 'object') return null;
  const body = error.cause as { error?: { code?: unknown; message?: unknown } };
  if (typeof body.error?.message !== 'string') return null;
  return typeof body.error.code === 'string'
    ? `${body.error.code}: ${body.error.message}`
    : body.error.message;
}

export function IncomeDashboard() {
  const [data, setData] = useState<IncomeDashboardResponse | null>(null);
  const [expenses, setExpenses] = useState<ExpenseItem[]>([]);
  const [rateInput, setRateInput] = useState('25');
  const [loading, setLoading] = useState(true);
  const [savingRate, setSavingRate] = useState(false);
  const [savingExpense, setSavingExpense] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [clearReceipt, setClearReceipt] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    setError: setFormError,
    formState: { errors: formErrors },
  } = useForm<ExpenseFormValues>({
    defaultValues: {
      expenseDate: todayUtc(),
      amountCents: '',
      category: 'Other',
      note: '',
      receipt: '',
    },
  });

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [income, expenseList] = await Promise.all([
        apiFetch('/api/income', { schema: incomeResponseSchema }),
        apiFetch('/api/expenses', { schema: expenseListSchema }),
      ]);
      setData(income);
      setExpenses(expenseList.items);
      setRateInput(String(income.taxRatePercent));
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : '';
      setError(
        message.includes('(403)')
          ? 'Income, tax, and expense tracking are available to active PaidQuick Pro members.'
          : 'We could not load income and expense data right now. Try again in a moment.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const saveRate = async () => {
    const rate = Number(rateInput);
    if (!Number.isInteger(rate) || rate < 0 || rate > 100) {
      toast.error('Enter a whole-number rate from 0% through 100%.');
      return;
    }
    setSavingRate(true);
    try {
      const result = await apiFetch('/api/income/settings', {
        method: 'PATCH',
        body: JSON.stringify({ taxRatePercent: rate }),
        schema: incomeSettingsResponseSchema,
      });
      setData((current) =>
        current
          ? {
              ...current,
              taxRatePercent: result.taxRatePercent,
              estimatedSetAsideCents: Math.round((current.paidCents * result.taxRatePercent) / 100),
            }
          : current,
      );
      setRateInput(String(result.taxRatePercent));
      toast.success('Tax estimate updated');
    } catch {
      toast.error('Could not save the tax rate.');
    } finally {
      setSavingRate(false);
    }
  };

  const resetExpenseForm = () => {
    reset({ expenseDate: todayUtc(), amountCents: '', category: 'Other', note: '', receipt: '' });
    setEditingId(null);
    setReceiptFile(null);
    setClearReceipt(false);
  };

  const editExpense = (expense: ExpenseItem) => {
    reset({
      expenseDate: expense.expenseDate,
      amountCents: (expense.amountCents / 100).toFixed(2),
      category: expense.category,
      note: expense.note ?? '',
      receipt: '',
    });
    setEditingId(expense.id);
    setReceiptFile(null);
    setClearReceipt(false);
  };

  const submitExpense = async (values: ExpenseFormValues) => {
    const amountCents = parseAmount(values.amountCents);
    if (amountCents === null) {
      setFormError('amountCents', {
        type: 'validate',
        message: 'Enter a positive amount, such as 125.00.',
      });
      return;
    }
    if (receiptFile && receiptFile.size > MAX_RECEIPT_BYTES) {
      setFormError('receipt', {
        type: 'validate',
        message: 'Receipt images must be smaller than 8 MB.',
      });
      return;
    }
    if (
      receiptFile &&
      !['image/jpeg', 'image/png', 'image/gif', 'image/webp'].includes(receiptFile.type)
    ) {
      setFormError('receipt', {
        type: 'validate',
        message: 'Use JPG, PNG, GIF, or WebP. HEIC and HEIF are unsupported.',
      });
      return;
    }
    setSavingExpense(true);
    try {
      const receipt = receiptFile
        ? {
            fileName: receiptFile.name,
            mimeType: receiptFile.type as 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp',
            data: await fileToBase64(receiptFile),
          }
        : undefined;
      const input = {
        expenseDate: values.expenseDate,
        amountCents,
        category: values.category,
        note: values.note.trim() || null,
        ...(receipt ? { receipt } : {}),
        ...(editingId && clearReceipt && !receipt ? { removeReceipt: true } : {}),
      };
      const parsed = expenseCreateSchema.safeParse(input);
      if (!editingId && !parsed.success) {
        for (const [field, messages] of Object.entries(parsed.error.flatten().fieldErrors)) {
          const message = messages?.[0];
          if (message && field in values) {
            setFormError(field as keyof ExpenseFormValues, { type: 'validate', message });
          }
        }
        return;
      }
      if (editingId) {
        await apiFetch('/api/expenses', {
          method: 'PATCH',
          body: JSON.stringify({ id: editingId, ...input }),
          schema: expenseItemSchema,
        });
      } else {
        await apiFetch('/api/expenses', {
          method: 'POST',
          body: JSON.stringify(input),
          schema: expenseItemSchema,
        });
      }
      resetExpenseForm();
      await loadDashboard();
      toast.success(editingId ? 'Expense updated' : 'Expense added');
    } catch (cause) {
      const mapped = cause instanceof Error && applyServerErrors(cause.cause, setFormError);
      if (!mapped) toast.error(apiErrorMessage(cause) ?? 'Could not save the expense.');
    } finally {
      setSavingExpense(false);
    }
  };

  const removeExpense = async (expense: ExpenseItem) => {
    if (
      !window.confirm(
        `Remove the ${money(expense.amountCents)} expense from ${formatDate(expense.expenseDate)}?`,
      )
    )
      return;
    try {
      await apiFetch('/api/expenses', {
        method: 'DELETE',
        body: JSON.stringify({ id: expense.id }),
      });
      if (editingId === expense.id) resetExpenseForm();
      await loadDashboard();
      toast.success('Expense removed');
    } catch (cause) {
      toast.error(apiErrorMessage(cause) ?? 'Could not remove the expense.');
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-80 items-center justify-center rounded-2xl border border-border/70 bg-card/60">
        <p className="flex items-center gap-3 text-sm text-muted-foreground" aria-live="polite">
          <LoaderCircle
            className="size-4 animate-spin motion-reduce:animate-none"
            aria-hidden="true"
          />
          Loading income, tax, and expenses…
        </p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <Card className="border-primary/20">
        <CardHeader>
          <CardTitle>
            {error?.includes('active PaidQuick') ? 'Pro income tools' : 'Income is unavailable'}
          </CardTitle>
          <CardDescription>{error ?? 'There is no income data to show yet.'}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button type="button" variant="outline" onClick={() => void loadDashboard()}>
            <RefreshCw aria-hidden="true" /> Try again
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-6">
      <section className="flex flex-col gap-3 rounded-2xl border border-primary/20 bg-primary/[0.06] p-6 sm:p-8">
        <Badge className="w-fit">Pro income + expenses</Badge>
        <div>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            See the cash story in one place.
          </h1>
          <p className="mt-2 max-w-2xl leading-7 text-muted-foreground">
            Track settled income, outstanding invoices, and the expenses that shape your net cash.
          </p>
        </div>
      </section>

      <section
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        aria-label="Income and expense summary"
      >
        <SummaryCard
          label="Paid income"
          value={money(data.paidCents)}
          detail="Settled cash across invoices"
        />
        <SummaryCard
          label="Total expenses"
          value={money(data.totalExpensesCents)}
          detail="Tracked costs to date"
        />
        <SummaryCard
          label="Net cash"
          value={money(data.netCashCents)}
          detail="Paid income less tracked expenses"
        />
        <SummaryCard
          label="Outstanding"
          value={money(data.outstandingCents)}
          detail="Expected, not counted as paid"
        />
        <SummaryCard
          label="Expenses this month"
          value={money(data.currentMonthExpensesCents)}
          detail={data.currentMonth}
        />
        <SummaryCard
          label="Tax set-aside"
          value={money(data.estimatedSetAsideCents)}
          detail={`${data.taxRatePercent}% of paid income · Estimate only — not tax advice`}
        />
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Estimated self-employment tax</CardTitle>
          <CardDescription>
            Choose the percentage you want to reserve from paid income.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="grid gap-2">
            <Label htmlFor="income-tax-rate">Set-aside percentage</Label>
            <div className="flex items-center gap-2">
              <Input
                id="income-tax-rate"
                className="w-28"
                inputMode="numeric"
                type="number"
                min={0}
                max={100}
                step={1}
                value={rateInput}
                onChange={(event) => setRateInput(event.target.value)}
                disabled={savingRate}
              />
              <span className="text-sm text-muted-foreground">%</span>
              <Button type="button" onClick={() => void saveRate()} disabled={savingRate}>
                {savingRate ? 'Saving…' : 'Save rate'}
              </Button>
            </div>
          </div>
          <p className="max-w-sm text-sm font-medium text-muted-foreground">
            {data.disclaimer}. This estimate uses paid income only and is not tax advice.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{editingId ? 'Edit expense' : 'Add an expense'}</CardTitle>
          <CardDescription>
            Record a positive USD cost. Receipt photos accept JPG, PNG, GIF, or WebP up to 8 MB;
            HEIC and HEIF are unsupported.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            className="grid gap-4"
            onSubmit={(event) => void handleSubmit(submitExpense)(event)}
            noValidate
          >
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="grid gap-2">
                <Label htmlFor="expense-date">Date</Label>
                <Input
                  id="expense-date"
                  type="date"
                  {...register('expenseDate', { required: 'Choose an expense date.' })}
                  disabled={savingExpense}
                />
                <FieldError error={formErrors.expenseDate} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="expense-amount">Amount (USD)</Label>
                <Input
                  id="expense-amount"
                  inputMode="decimal"
                  placeholder="0.00"
                  {...register('amountCents', { required: 'Enter an amount.' })}
                  disabled={savingExpense}
                  aria-describedby="expense-amount-help"
                />
                <p id="expense-amount-help" className="text-xs text-muted-foreground">
                  Stored as whole cents.
                </p>
                <FieldError error={formErrors.amountCents} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="expense-category">Category</Label>
                <select
                  id="expense-category"
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm"
                  {...register('category')}
                  disabled={savingExpense}
                >
                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
                <FieldError error={formErrors.category} />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="expense-note">
                Note <span className="font-normal text-muted-foreground">(optional)</span>
              </Label>
              <Textarea
                id="expense-note"
                rows={3}
                placeholder="What was this for?"
                {...register('note')}
                disabled={savingExpense}
              />
              <FieldError error={formErrors.note} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="expense-receipt">
                Receipt photo <span className="font-normal text-muted-foreground">(optional)</span>
              </Label>
              <Input
                id="expense-receipt"
                type="file"
                accept="image/jpeg,image/png,image/gif,image/webp,.jpg,.jpeg,.png,.gif,.webp"
                {...register('receipt')}
                onChange={(event) => setReceiptFile(event.target.files?.[0] ?? null)}
                disabled={savingExpense}
              />
              <FieldError error={formErrors.receipt} />
              {editingId &&
              expenses.find((expense) => expense.id === editingId)?.receiptFileName ? (
                <label className="flex items-center gap-2 text-sm text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={clearReceipt}
                    onChange={(event) => setClearReceipt(event.target.checked)}
                    disabled={savingExpense || Boolean(receiptFile)}
                  />
                  Remove current receipt
                </label>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={savingExpense}>
                {savingExpense ? 'Saving…' : editingId ? 'Save expense' : 'Add expense'}
              </Button>
              {editingId ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={resetExpenseForm}
                  disabled={savingExpense}
                >
                  Cancel
                </Button>
              ) : null}
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="min-w-0">
        <CardHeader>
          <CardTitle>Income, expenses, and net cash by month</CardTitle>
          <CardDescription>
            Expenses are tracked costs for cash context; the tax estimate remains based on paid
            income only.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {data.months.length === 0 ? (
            <p className="text-sm text-muted-foreground">No income or expense history yet.</p>
          ) : (
            <>
              <div className="grid gap-3 sm:hidden">
                {data.months.map((month) => (
                  <article
                    key={month.month}
                    className="grid gap-3 rounded-xl border border-border/70 p-4"
                  >
                    <h3 className="font-medium">{month.label}</h3>
                    <dl className="grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <dt className="text-muted-foreground">Paid</dt>
                        <dd className="mt-1 tabular-nums">{money(month.paidCents)}</dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground">Expenses</dt>
                        <dd className="mt-1 tabular-nums">{money(month.expenseCents)}</dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground">Net cash</dt>
                        <dd className="mt-1 font-medium tabular-nums">
                          {money(month.netCashCents)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground">Outstanding</dt>
                        <dd className="mt-1 tabular-nums">{money(month.outstandingCents)}</dd>
                      </div>
                      <div className="col-span-2">
                        <dt className="text-muted-foreground">Invoiced</dt>
                        <dd className="mt-1 tabular-nums">{money(month.issuedCents)}</dd>
                      </div>
                    </dl>
                  </article>
                ))}
              </div>
              <div className="hidden overflow-x-auto sm:block">
                <table className="w-full min-w-[46rem] text-left text-sm">
                  <thead className="border-b text-xs uppercase tracking-wide text-muted-foreground">
                    <tr>
                      <th className="px-2 py-3 font-medium">Month</th>
                      <th className="px-2 py-3 text-right font-medium">Paid</th>
                      <th className="px-2 py-3 text-right font-medium">Expenses</th>
                      <th className="px-2 py-3 text-right font-medium">Net cash</th>
                      <th className="px-2 py-3 text-right font-medium">Invoiced</th>
                      <th className="px-2 py-3 text-right font-medium">Outstanding</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.months.map((month) => (
                      <tr key={month.month} className="border-b border-border/60 last:border-0">
                        <th className="px-2 py-3 font-medium">{month.label}</th>
                        <td className="px-2 py-3 text-right tabular-nums">
                          {money(month.paidCents)}
                        </td>
                        <td className="px-2 py-3 text-right tabular-nums">
                          {money(month.expenseCents)}
                        </td>
                        <td className="px-2 py-3 text-right font-medium tabular-nums">
                          {money(month.netCashCents)}
                        </td>
                        <td className="px-2 py-3 text-right tabular-nums">
                          {money(month.issuedCents)}
                        </td>
                        <td className="px-2 py-3 text-right tabular-nums">
                          {money(month.outstandingCents)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Expense ledger</CardTitle>
          <CardDescription>
            {expenses.length === 0
              ? 'Your tracked costs will appear here.'
              : `${expenses.length} tracked expense${expenses.length === 1 ? '' : 's'}.`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {expenses.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Add your first expense above to start the ledger.
            </p>
          ) : (
            <>
              <div className="grid gap-3 sm:hidden">
                {expenses.map((expense) => (
                  <article
                    key={expense.id}
                    className="grid min-w-0 gap-3 rounded-xl border border-border/70 p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="break-words font-medium">{expense.category}</h3>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {formatDate(expense.expenseDate)}
                        </p>
                      </div>
                      <p className="shrink-0 font-medium tabular-nums">
                        {money(expense.amountCents)}
                      </p>
                    </div>
                    <p className="break-words text-sm text-muted-foreground">
                      {expense.note || 'No note'}
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {expense.receiptUrl ? (
                        <a
                          className="min-h-11 inline-flex items-center text-sm text-primary underline-offset-4 hover:underline"
                          href={expense.receiptUrl}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {expense.receiptFileName ?? 'View receipt'}
                        </a>
                      ) : (
                        <span className="text-sm text-muted-foreground">No receipt</span>
                      )}
                      <div className="flex gap-1">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => editExpense(expense)}
                        >
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => void removeExpense(expense)}
                        >
                          Remove
                        </Button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
              <div className="hidden overflow-x-auto sm:block">
                <table className="w-full min-w-[42rem] text-left text-sm">
                  <thead className="border-b text-xs uppercase tracking-wide text-muted-foreground">
                    <tr>
                      <th className="px-2 py-3 font-medium">Date</th>
                      <th className="px-2 py-3 font-medium">Category</th>
                      <th className="px-2 py-3 font-medium">Note</th>
                      <th className="px-2 py-3 text-right font-medium">Amount</th>
                      <th className="px-2 py-3 font-medium">Receipt</th>
                      <th className="px-2 py-3 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {expenses.map((expense) => (
                      <tr key={expense.id} className="border-b border-border/60 last:border-0">
                        <td className="whitespace-nowrap px-2 py-3">
                          {formatDate(expense.expenseDate)}
                        </td>
                        <td className="px-2 py-3">{expense.category}</td>
                        <td className="max-w-56 px-2 py-3 text-muted-foreground">
                          {expense.note || '—'}
                        </td>
                        <td className="px-2 py-3 text-right font-medium tabular-nums">
                          {money(expense.amountCents)}
                        </td>
                        <td className="px-2 py-3">
                          {expense.receiptUrl ? (
                            <a
                              className="text-primary underline-offset-4 hover:underline"
                              href={expense.receiptUrl}
                              target="_blank"
                              rel="noreferrer"
                            >
                              {expense.receiptFileName ?? 'View receipt'}
                            </a>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="px-2 py-3">
                          <div className="flex justify-end gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => editExpense(expense)}
                              aria-label={`Edit expense from ${formatDate(expense.expenseDate)}`}
                            >
                              <Pencil aria-hidden="true" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => void removeExpense(expense)}
                              aria-label={`Remove expense from ${formatDate(expense.expenseDate)}`}
                            >
                              <Trash2 aria-hidden="true" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function FieldError({ error }: { error: FieldErrors<ExpenseFormValues>[keyof ExpenseFormValues] }) {
  return error?.message ? (
    <p className="text-sm text-destructive" role="alert">
      {error.message}
    </p>
  ) : null;
}

function SummaryCard({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <Card>
      <CardContent className="p-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {label}
        </p>
        <p className="mt-2 text-2xl font-semibold tracking-tight tabular-nums">{value}</p>
        <p className="mt-1 text-xs text-muted-foreground">{detail}</p>
      </CardContent>
    </Card>
  );
}
