// @polsia:user-owned — normalized trial eligibility signals.

export interface TrialSignalValues {
  paymentHandle?: string | null;
  browser?: string | null;
  phone?: string | null;
  businessName?: string | null;
}

export interface TrialSignalHashes {
  paymentHandleHash: string | null;
  browserHash: string | null;
  phoneHash: string | null;
  businessNameHash: string | null;
}

const SIGNAL_FIELDS = [
  'paymentHandleHash',
  'browserHash',
  'phoneHash',
  'businessNameHash',
] as const;

export type TrialSignalHashField = (typeof SIGNAL_FIELDS)[number];

export function normalizeBusinessName(value: string | null | undefined): string | null {
  if (!value) return null;
  const words = value.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  const normalized = words.filter((word) => word !== 'llc' && word !== 'inc').join('');
  return normalized || null;
}

function normalizeCompact(value: string | null | undefined): string | null {
  const normalized = value?.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '') ?? '';
  return normalized.length >= 3 ? normalized : null;
}

function normalizePhone(value: string | null | undefined): string | null {
  const normalized = value?.replace(/\D/g, '') ?? '';
  return normalized.length >= 7 ? normalized : null;
}

export function normalizedTrialSignalValues(
  input: TrialSignalValues,
  browserFallback?: string | null,
): Record<TrialSignalHashField, string | null> {
  return {
    paymentHandleHash: normalizeCompact(input.paymentHandle),
    browserHash: normalizeCompact(input.browser ?? browserFallback),
    phoneHash: normalizePhone(input.phone),
    businessNameHash: normalizeBusinessName(input.businessName),
  };
}

export function matchingTrialSignalCount(
  current: Partial<Record<TrialSignalHashField, string | null>>,
  prior: Partial<Record<TrialSignalHashField, string | null>>,
): number {
  return SIGNAL_FIELDS.filter((field) => {
    const currentValue = current[field];
    return Boolean(currentValue && prior[field] && currentValue === prior[field]);
  }).length;
}

export function isRepeatTrialSignalMatch(
  current: Partial<Record<TrialSignalHashField, string | null>>,
  prior: Partial<Record<TrialSignalHashField, string | null>>,
): boolean {
  return matchingTrialSignalCount(current, prior) >= 2;
}
