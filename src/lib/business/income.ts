// @polsia:user-owned — pure Pro income aggregation and estimated tax math.

import type { ExpenseAggregationInput } from '@/lib/business/expenses';
import { expenseMonthKey, normalizeExpenseAmountCents } from '@/lib/business/expenses';
import {
  type InvoiceLifecycleStatus,
  isEligibleForOutstandingTotals,
} from '@/lib/business/invoice-status';

export const DEFAULT_INCOME_TAX_RATE_PERCENT = 25;
export const INCOME_TAX_DISCLAIMER = 'Estimate, not tax advice';

export interface IncomeInvoiceInput {
  id: string;
  invoiceNumber: string;
  clientName: string;
  totalCents: number;
  issueDate: string;
  dueDate: string;
  status: InvoiceLifecycleStatus;
}

export interface IncomeSettlementInput {
  invoiceId: string;
  amountCents: number;
  settledAt: Date | string;
}

export interface IncomeMonth {
  month: string;
  label: string;
  issuedCents: number;
  paidCents: number;
  outstandingCents: number;
  expenseCents: number;
  netCashCents: number;
}

export interface IncomeClient {
  clientName: string;
  invoiceCount: number;
  invoicedCents: number;
  paidCents: number;
  outstandingCents: number;
}

export interface IncomePaidInvoice {
  invoiceId: string;
  invoiceNumber: string;
  clientName: string;
  amountCents: number;
  paymentMonth: string;
}

export interface IncomeExpectedInvoice {
  invoiceId: string;
  invoiceNumber: string;
  clientName: string;
  amountCents: number;
  dueMonth: string;
}

export interface IncomeAggregation {
  months: IncomeMonth[];
  clients: IncomeClient[];
  paidCents: number;
  outstandingCents: number;
  currentMonthPaidCents: number;
  currentMonthExpectedCents: number;
  totalExpensesCents: number;
  currentMonthExpensesCents: number;
  netCashCents: number;
  currentMonthNetCashCents: number;
  paidInvoices: IncomePaidInvoice[];
  expectedUnpaidInvoices: IncomeExpectedInvoice[];
  taxRatePercent: number;
  estimatedSetAsideCents: number;
  disclaimer: string;
  currentMonth: string;
}

function validDate(value: Date | string | null | undefined): Date | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function validDateOnly(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function monthKey(value: Date | string): string | null {
  const date = validDate(value);
  if (!date || Number.isNaN(date.getTime())) return null;
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

function monthLabel(month: string): string {
  const date = new Date(`${month}-01T00:00:00.000Z`);
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

function positiveCents(value: number): number {
  return Number.isSafeInteger(value) && value > 0 ? value : 0;
}

export function normalizeIncomeTaxRate(value: number | null | undefined): number {
  return value !== null &&
    value !== undefined &&
    Number.isInteger(value) &&
    value >= 0 &&
    value <= 100
    ? value
    : DEFAULT_INCOME_TAX_RATE_PERCENT;
}

export function calculateEstimatedSetAsideCents(paidCents: number, ratePercent: number): number {
  return Math.round((positiveCents(paidCents) * normalizeIncomeTaxRate(ratePercent)) / 100);
}

export function aggregateIncome(
  invoices: readonly IncomeInvoiceInput[],
  settlements: readonly IncomeSettlementInput[],
  taxRatePercent = DEFAULT_INCOME_TAX_RATE_PERCENT,
  now = new Date(),
  expenses: readonly ExpenseAggregationInput[] = [],
): IncomeAggregation {
  const currentMonth = monthKey(now) ?? '1970-01';
  const invoiceMap = new Map(
    invoices
      .filter(
        (invoice) =>
          validDateOnly(invoice.issueDate) &&
          validDateOnly(invoice.dueDate) &&
          positiveCents(invoice.totalCents) > 0,
      )
      .map((invoice) => [invoice.id, invoice] as const),
  );
  const settlementsByInvoice = new Map<string, IncomeSettlementInput[]>();
  for (const settlement of settlements) {
    if (!invoiceMap.has(settlement.invoiceId) || positiveCents(settlement.amountCents) === 0)
      continue;
    if (!validDate(settlement.settledAt)) continue;
    const existing = settlementsByInvoice.get(settlement.invoiceId) ?? [];
    existing.push(settlement);
    settlementsByInvoice.set(settlement.invoiceId, existing);
  }

  const monthMap = new Map<string, IncomeMonth>();
  const clientMap = new Map<string, IncomeClient>();
  const paidInvoices = new Map<string, IncomePaidInvoice>();
  const expectedUnpaidInvoices: IncomeExpectedInvoice[] = [];
  let paidCents = 0;
  let outstandingCents = 0;
  let currentMonthPaidCents = 0;
  let currentMonthExpectedCents = 0;

  const ensureMonth = (month: string): IncomeMonth => {
    const existing = monthMap.get(month);
    if (existing) return existing;
    const created = {
      month,
      label: monthLabel(month),
      issuedCents: 0,
      paidCents: 0,
      outstandingCents: 0,
      expenseCents: 0,
      netCashCents: 0,
    };
    monthMap.set(month, created);
    return created;
  };

  for (const invoice of invoiceMap.values()) {
    const invoiceTotal = positiveCents(invoice.totalCents);
    const issueMonth = monthKey(invoice.issueDate);
    const dueMonth = monthKey(invoice.dueDate);
    if (!issueMonth || !dueMonth) continue;
    ensureMonth(issueMonth).issuedCents += invoiceTotal;

    const invoiceSettlements = settlementsByInvoice.get(invoice.id) ?? [];
    const settledTotal = invoiceSettlements.reduce(
      (sum, settlement) => sum + positiveCents(settlement.amountCents),
      0,
    );
    const invoicePaid = Math.min(invoiceTotal, settledTotal);
    const invoiceOutstanding = isEligibleForOutstandingTotals(invoice.status)
      ? Math.max(invoiceTotal - invoicePaid, 0)
      : 0;
    paidCents += invoicePaid;
    outstandingCents += invoiceOutstanding;

    const client = clientMap.get(invoice.clientName) ?? {
      clientName: invoice.clientName,
      invoiceCount: 0,
      invoicedCents: 0,
      paidCents: 0,
      outstandingCents: 0,
    };
    client.invoiceCount += 1;
    client.invoicedCents += invoiceTotal;
    client.paidCents += invoicePaid;
    client.outstandingCents += invoiceOutstanding;
    clientMap.set(invoice.clientName, client);

    if (invoiceOutstanding > 0) {
      ensureMonth(dueMonth).outstandingCents += invoiceOutstanding;
      expectedUnpaidInvoices.push({
        invoiceId: invoice.id,
        invoiceNumber: invoice.invoiceNumber,
        clientName: invoice.clientName,
        amountCents: invoiceOutstanding,
        dueMonth,
      });
      if (dueMonth === currentMonth) currentMonthExpectedCents += invoiceOutstanding;
    }

    for (const settlement of invoiceSettlements) {
      const paymentMonth = monthKey(settlement.settledAt);
      if (!paymentMonth) continue;
      const amountCents = positiveCents(settlement.amountCents);
      ensureMonth(paymentMonth).paidCents += amountCents;
      if (paymentMonth === currentMonth) {
        currentMonthPaidCents += amountCents;
        const existing = paidInvoices.get(invoice.id);
        if (existing) existing.amountCents += amountCents;
        else {
          paidInvoices.set(invoice.id, {
            invoiceId: invoice.id,
            invoiceNumber: invoice.invoiceNumber,
            clientName: invoice.clientName,
            amountCents,
            paymentMonth,
          });
        }
      }
    }
  }

  let totalExpensesCents = 0;
  let currentMonthExpensesCents = 0;
  for (const expense of expenses) {
    const expenseMonth = expenseMonthKey(expense.expenseDate);
    const amountCents = normalizeExpenseAmountCents(expense.amountCents);
    if (!expenseMonth || amountCents === 0) continue;
    const month = ensureMonth(expenseMonth);
    month.expenseCents += amountCents;
    totalExpensesCents += amountCents;
    if (expenseMonth === currentMonth) currentMonthExpensesCents += amountCents;
  }

  for (const month of monthMap.values()) {
    month.netCashCents = month.paidCents - month.expenseCents;
  }

  return {
    months: [...monthMap.values()].sort((left, right) => right.month.localeCompare(left.month)),
    clients: [...clientMap.values()].sort((left, right) => right.paidCents - left.paidCents),
    paidCents,
    outstandingCents,
    currentMonthPaidCents,
    currentMonthExpectedCents,
    totalExpensesCents,
    currentMonthExpensesCents,
    netCashCents: paidCents - totalExpensesCents,
    currentMonthNetCashCents: currentMonthPaidCents - currentMonthExpensesCents,
    paidInvoices: [...paidInvoices.values()],
    expectedUnpaidInvoices: expectedUnpaidInvoices.sort((left, right) =>
      left.dueMonth.localeCompare(right.dueMonth),
    ),
    taxRatePercent: normalizeIncomeTaxRate(taxRatePercent),
    estimatedSetAsideCents: calculateEstimatedSetAsideCents(paidCents, taxRatePercent),
    disclaimer: INCOME_TAX_DISCLAIMER,
    currentMonth,
  };
}
