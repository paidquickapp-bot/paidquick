// @polsia:user-owned

import { z } from 'zod';
import { paymentStatusSchema } from '@/lib/contracts/invoice-payments';

export const emptyFilters = z.object({}).strict();
export type EmptyFilters = z.infer<typeof emptyFilters>;

export function parseFilters(raw: unknown): { ok: true; value: EmptyFilters } | { ok: false } {
  const parsed = emptyFilters.safeParse(raw);
  return parsed.success ? { ok: true, value: parsed.data } : { ok: false };
}

export function iso(value: Date | null): string | null {
  return value?.toISOString() ?? null;
}

export function amount(cents: number): string {
  const sign = cents < 0 ? '-' : '';
  const absolute = Math.abs(cents);
  return `${sign}${Math.floor(absolute / 100)}.${String(absolute % 100).padStart(2, '0')}`;
}

export function dateOnly(meta: Array<{ label: string; value: string }> | undefined, label: string) {
  const value = meta?.find((row) => row.label === label)?.value ?? '';
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null;
}

export function dateOnlyValue(value: Date): string {
  return value.toISOString().slice(0, 10);
}

export function paymentStatus(value: string): 'pending' | 'succeeded' | 'failed' {
  const parsed = paymentStatusSchema.safeParse(value);
  return parsed.success ? parsed.data : 'failed';
}
