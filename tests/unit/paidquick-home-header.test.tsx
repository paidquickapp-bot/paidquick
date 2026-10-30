// @polsia:user-owned — PaidQuick homepage account navigation regression coverage.

import { act, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const sessionMock = vi.hoisted(() => ({ current: null as unknown }));

vi.mock('@/components/custom/dashboard/use-retryable-session', () => ({
  useRetryableSession: () => sessionMock.current,
}));

vi.mock('@/lib/business/auth-sign-out', () => ({ signOutAndRedirect: vi.fn() }));

import { PaidQuickHomeHeader } from '@/components/custom/paidquick-home-header';

function makePendingSession() {
  return {
    data: null,
    isPending: true,
    isRetryableError: false,
    retrySession: vi.fn(),
    refetch: vi.fn(),
  };
}

function makeSignedInSession(isPending = false) {
  return {
    data: {
      user: {
        id: 'user_123',
        name: 'PaidQuick User',
        email: 'user@example.test',
      },
      session: { id: 'session_123' },
    },
    isPending,
    isRetryableError: false,
    retrySession: vi.fn(),
    refetch: vi.fn(),
  };
}

function DelayedSessionHeader() {
  const [sessionState, setSessionState] = useState<
    ReturnType<typeof makePendingSession> | ReturnType<typeof makeSignedInSession>
  >(makePendingSession);
  sessionMock.current = sessionState;

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setSessionState(makeSignedInSession());
    }, 11_000);

    return () => window.clearTimeout(timeout);
  }, []);

  return <PaidQuickHomeHeader />;
}

describe('PaidQuick homepage account header', () => {
  let container: HTMLDivElement;
  let root: ReturnType<typeof createRoot>;

  beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    sessionMock.current = makePendingSession();
    container = document.createElement('div');
    document.body.append(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('renders signed-out actions in the initial homepage header while session is pending', () => {
    const markup = renderToStaticMarkup(<PaidQuickHomeHeader />);

    expect(markup).toContain('Log in');
    expect(markup).toContain('Sign up');
    expect(markup).not.toContain('Profile');
    expect(markup).not.toContain('Sign out');
  });

  it('replaces signed-out actions after a session response delayed beyond ten seconds', async () => {
    vi.useFakeTimers();

    await act(async () => {
      root.render(<DelayedSessionHeader />);
    });

    expect(container.textContent).toContain('Log in');
    expect(container.textContent).toContain('Sign up');

    await act(async () => {
      await vi.advanceTimersByTimeAsync(10_001);
    });

    expect(container.textContent).toContain('Log in');
    expect(container.textContent).toContain('Sign up');

    await act(async () => {
      await vi.advanceTimersByTimeAsync(999);
    });

    expect(container.textContent).toContain('Profile');
    expect(container.textContent).toContain('Sign out');
    expect(container.textContent).not.toContain('Log in');
    expect(container.textContent).not.toContain('Sign up');
  });

  it('shows available account data even if the session hook still reports a pending refresh', async () => {
    sessionMock.current = makeSignedInSession(true);

    await act(async () => {
      root.render(<PaidQuickHomeHeader />);
    });

    expect(container.textContent).toContain('Profile');
    expect(container.textContent).toContain('Sign out');
    expect(container.textContent).not.toContain('Log in');
    expect(container.textContent).not.toContain('Sign up');
  });
});
