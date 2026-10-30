// @polsia:user-owned — canonical public URL builder for PaidQuick links.

// NEXT_PUBLIC_CANONICAL_ORIGIN lets a test deployment build links to itself.
export const CANONICAL_ORIGIN: string = (
  process.env.NEXT_PUBLIC_CANONICAL_ORIGIN?.trim() || 'https://www.paidquickapp.com'
).replace(/\/+$/, '');

export type HostedInvoicePathKind = 'page' | 'pdf';

/** Build a token-scoped hosted-invoice path with the token isolated as one URL segment. */
export function hostedInvoicePath(token: string, kind: HostedInvoicePathKind = 'page'): string {
  const normalizedToken = token.trim();
  if (!normalizedToken) throw new Error('Hosted invoice token is required.');

  const encodedToken = encodeURIComponent(normalizedToken);
  return kind === 'pdf' ? `api/invoices/${encodedToken}/pdf` : `invoice/${encodedToken}`;
}

/** Build a PaidQuick URL while preserving the supplied path, query, and hash. */
export function canonicalUrl(path: string): string {
  if (!path) throw new Error('A canonical URL path is required.');
  if (/^[a-z][a-z\d+.-]*:\/\//i.test(path)) {
    throw new Error('Canonical URL paths must be relative.');
  }

  return `${CANONICAL_ORIGIN}/${path.replace(/^\/+/, '')}`;
}
