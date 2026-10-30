// @polsia:user-owned — review captured outbound messages for labelled QA accounts.
'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api-client';
import { type QaEmail, qaEmailListSchema } from '@/lib/contracts/qa-emails';

const dateFormatter = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'UTC',
});

function responsiveEmailPreview(htmlBody: string): string {
  return `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>html,body{margin:0;max-width:100%;overflow-wrap:anywhere}*{box-sizing:border-box;max-width:100%}img{height:auto}</style></head><body>${htmlBody}</body></html>`;
}

function EmailCard({ email }: { email: QaEmail }) {
  return (
    <article className="rounded-xl border border-border bg-card p-5 text-card-foreground shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h2 className="break-words text-base font-semibold">{email.subject}</h2>
          <p className="mt-1 break-all text-sm text-muted-foreground">To: {email.recipient}</p>
        </div>
        <time
          className="shrink-0 text-xs text-muted-foreground"
          dateTime={email.sentAt}
          title={`${dateFormatter.format(new Date(email.sentAt))} UTC`}
        >
          {dateFormatter.format(new Date(email.sentAt))} UTC
        </time>
      </div>

      <p className="mt-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        QA {email.qaAccountKind} account
      </p>

      <div className="mt-5 grid gap-4 xl:grid-cols-2">
        <section aria-label="Plain text message">
          <h3 className="text-sm font-semibold">Text body</h3>
          <pre className="mt-2 max-h-96 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-muted p-4 font-sans text-sm leading-6">
            {email.textBody}
          </pre>
        </section>
        <section aria-label="HTML message preview">
          <h3 className="text-sm font-semibold">HTML preview</h3>
          <iframe
            className="mt-2 h-96 w-full rounded-lg border border-border bg-white"
            title={`HTML preview: ${email.subject}`}
            sandbox=""
            referrerPolicy="no-referrer"
            srcDoc={responsiveEmailPreview(email.htmlBody)}
          />
        </section>
      </div>

      <section className="mt-5" aria-label="Email links">
        <h3 className="text-sm font-semibold">Clickable links</h3>
        {email.links.length > 0 ? (
          <ul className="mt-2 grid gap-2 sm:grid-cols-2">
            {email.links.map((link) => (
              <li key={`${email.id}-${link.url}`} className="min-w-0">
                <a
                  className="block break-all text-sm text-primary underline underline-offset-4 hover:text-primary/80"
                  href={link.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">No links were found in this message.</p>
        )}
      </section>

      {email.pdfLinks.length > 0 && (
        <section className="mt-5 rounded-lg border border-border bg-muted/50 p-4">
          <h3 className="text-sm font-semibold">Viewable PDF links</h3>
          <ul className="mt-2 grid gap-2">
            {email.pdfLinks.map((link) => (
              <li key={`${email.id}-pdf-${link.url}`} className="min-w-0">
                <a
                  className="break-all text-sm font-medium text-primary underline underline-offset-4"
                  href={link.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}

export function QaEmailLogPanel() {
  const [emails, setEmails] = useState<QaEmail[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadPage = useCallback(async (cursor?: string) => {
    setError(null);
    if (cursor) setIsLoadingMore(true);
    else setIsLoading(true);

    try {
      const path = cursor
        ? `/api/admin/qa-emails?cursor=${encodeURIComponent(cursor)}`
        : '/api/admin/qa-emails';
      const result = await apiFetch(path, { schema: qaEmailListSchema });
      setEmails((current) => (cursor ? [...current, ...result.items] : result.items));
      setNextCursor(result.nextCursor);
    } catch {
      setError('Could not load QA emails. Refresh this page to retry.');
    } finally {
      setIsLoading(false);
      setIsLoadingMore(false);
    }
  }, []);

  useEffect(() => {
    void loadPage();
  }, [loadPage]);

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
          Admin tools
        </p>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">QA email history</h1>
        <p className="max-w-3xl text-sm leading-6 text-muted-foreground">
          Messages to explicitly labelled QA users and clients are captured here with no email
          provider handoff. QA addresses ending in <code>.invalid</code> are non-deliverable; their
          message content and links are retained for review.
        </p>
      </header>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm"
        >
          {error}
        </div>
      )}

      {isLoading ? (
        <output className="text-sm text-muted-foreground">Loading QA emails…</output>
      ) : emails.length === 0 ? (
        <section className="rounded-xl border border-dashed border-border bg-card px-6 py-12 text-center">
          <h2 className="text-base font-semibold">No QA emails captured yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
            Send an email to a labelled QA user or client to review its content here. A{' '}
            <code>.invalid</code>
            address alone does not create a log entry.
          </p>
        </section>
      ) : (
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Showing {emails.length} captured {emails.length === 1 ? 'message' : 'messages'}.
          </p>
          {emails.map((email) => (
            <EmailCard key={email.id} email={email} />
          ))}
        </div>
      )}

      {nextCursor && (
        <button
          type="button"
          onClick={() => void loadPage(nextCursor)}
          disabled={isLoadingMore}
          className="inline-flex h-10 items-center justify-center rounded-md border border-border px-4 text-sm font-medium transition-colors hover:bg-muted disabled:cursor-wait disabled:opacity-60"
        >
          {isLoadingMore ? 'Loading older emails…' : 'Load older emails'}
        </button>
      )}
    </div>
  );
}
