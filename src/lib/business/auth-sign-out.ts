// @polsia:user-owned
'use client';

import { signOut } from '@/lib/auth-client';

function canonicalAuthFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const requestUrl = new URL(
    input instanceof Request ? input.url : input.toString(),
    window.location.origin,
  );

  if (requestUrl.hostname !== 'paidquickapp.com') {
    return fetch(input, init);
  }

  requestUrl.hostname = 'www.paidquickapp.com';
  const canonicalRequest =
    input instanceof Request ? new Request(requestUrl, input) : new Request(requestUrl, init);
  return fetch(canonicalRequest, { credentials: 'include' });
}

export async function signOutAndRedirect(destination: '/' | '/login'): Promise<void> {
  const result = await signOut({
    fetchOptions: {
      credentials: 'include',
      customFetchImpl: canonicalAuthFetch,
    },
  });

  if (result.error) {
    throw new Error('Better Auth could not end the session.');
  }

  window.location.assign(destination);
}
