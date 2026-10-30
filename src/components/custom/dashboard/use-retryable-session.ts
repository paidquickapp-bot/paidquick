// @polsia:user-owned
'use client';

import { useCallback, useEffect, useRef } from 'react';
import { useSession } from '@/lib/auth-client';

const MAX_AUTOMATIC_RETRIES = 2;
const RETRY_DELAY_MS = 1_000;

export function useRetryableSession() {
  const sessionState = useSession();
  const automaticRetries = useRef(0);
  const isRetryableError = (sessionState.error?.status ?? 0) >= 500;

  useEffect(() => {
    if (!sessionState.error) {
      if (!sessionState.isPending && !sessionState.isRefetching) {
        automaticRetries.current = 0;
      }
      return;
    }

    if (!isRetryableError || automaticRetries.current >= MAX_AUTOMATIC_RETRIES) return;

    const timeout = window.setTimeout(() => {
      automaticRetries.current += 1;
      void sessionState.refetch();
    }, RETRY_DELAY_MS);

    return () => window.clearTimeout(timeout);
  }, [
    isRetryableError,
    sessionState.error,
    sessionState.isPending,
    sessionState.isRefetching,
    sessionState.refetch,
  ]);

  const retrySession = useCallback(() => {
    automaticRetries.current = MAX_AUTOMATIC_RETRIES;
    void sessionState.refetch();
  }, [sessionState.refetch]);

  return { ...sessionState, isRetryableError, retrySession };
}
