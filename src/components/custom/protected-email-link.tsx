// @polsia:user-owned — email links that Cloudflare's Email Address Obfuscation leaves alone.
//
// paidquickapp.com sits behind Cloudflare (DigitalOcean App Platform), which rewrites every
// `mailto:` link and every email address it finds in the HTML into `/cdn-cgi/l/email-protection`
// links. Those 404 for search engines, need Cloudflare's injected decoder script for visitors,
// and that decoder would be blocked by a strict Content-Security-Policy.
//
// So the server HTML never contains a mailto: link or an address Cloudflare can match: the
// address is split around "@" with a <span> (copying the text still gives a clean address), and
// the mailto: href is set in the browser after the page loads.

'use client';

import { type ReactNode, useEffect, useState } from 'react';

/** "name@domain" rendered so the raw HTML never contains a matchable address. */
export function EmailText({ email }: { email: string }) {
  const at = email.indexOf('@');
  if (at < 0) return <>{email}</>;
  return (
    <>
      {email.slice(0, at)}
      <span>@</span>
      {email.slice(at + 1)}
    </>
  );
}

/** A mailto: href that is only added in the browser (undefined in the server HTML). */
export function useClientHref(href: string): string | undefined {
  const [clientHref, setClientHref] = useState<string | undefined>(undefined);
  useEffect(() => {
    setClientHref(href);
  }, [href]);
  return clientHref;
}

export function ProtectedEmailLink({
  email,
  className,
  children,
  fallbackHref = '/contact',
}: {
  email: string;
  className?: string;
  /** Link text; defaults to the address itself. */
  children?: ReactNode;
  /** Where the link points before the page loads (and for search engines). */
  fallbackHref?: string;
}) {
  const href = useClientHref(`mailto:${email}`);
  return (
    <a href={href ?? fallbackHref} className={className}>
      {children ?? <EmailText email={email} />}
    </a>
  );
}
