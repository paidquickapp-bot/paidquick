// @polsia:user-owned — bounded retries and safe server-side API diagnostics.

const RETRYABLE_DATABASE_CODES = new Set(['P1001', 'P1008', 'P1017', 'P2024', 'P2034']);

function recordOf(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : null;
}

function errorCodeOf(error: unknown): string | undefined {
  const current = recordOf(error);
  const cause = recordOf(current?.cause);
  const code = current?.code ?? current?.errorCode ?? cause?.code ?? cause?.errorCode;
  return typeof code === 'string' ? code : undefined;
}

function isRetryableDatabaseError(error: unknown): boolean {
  return RETRYABLE_DATABASE_CODES.has(errorCodeOf(error) ?? '');
}

function delay(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

/** Retry only bounded, idempotent database work for Prisma's transient connection/transaction codes. */
export async function withTransientDatabaseRetry<T>(operation: () => Promise<T>): Promise<T> {
  const attempts = 3;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      if (attempt === attempts - 1 || !isRetryableDatabaseError(error)) throw error;
      await delay(40 * 2 ** attempt);
    }
  }
  throw new Error('Database operation did not complete.');
}

/** Log the route and a safe error class/code without request data or database messages. */
export function logApiFailure(route: string, error: unknown): void {
  const current = recordOf(error);
  const name = typeof current?.name === 'string' ? current.name : 'UnknownError';
  const code =
    errorCodeOf(error) ?? (error instanceof Error ? emailProxyStatus(error.message) : undefined);
  console.error('[api-failure]', { route, name, ...(code ? { code } : {}) });
}

function emailProxyStatus(message: string): string | undefined {
  const match = message.match(/email proxy send failed:\s*(\d{3})/i);
  return match?.[1] ? `EMAIL_PROXY_${match[1]}` : undefined;
}
