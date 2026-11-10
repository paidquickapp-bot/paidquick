// @polsia:user-owned — read-only list of website contact-form messages, newest first.
'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api-client';
import { type ContactMessage, contactMessageListSchema } from '@/lib/contracts/contact-messages';

const dateFormatter = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'America/New_York',
});

function replyHref(message: ContactMessage): string {
  const subject = encodeURIComponent('Re: your message to PaidQuick');
  return `mailto:${encodeURIComponent(message.email)}?subject=${subject}`;
}

function MessageCard({ message }: { message: ContactMessage }) {
  return (
    <article className="rounded-xl border border-border bg-card p-5 text-card-foreground shadow-sm">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h2 className="break-words text-base font-semibold">{message.name}</h2>
          <p className="mt-1 break-all text-sm text-muted-foreground">{message.email}</p>
        </div>
        <time className="shrink-0 text-xs text-muted-foreground" dateTime={message.createdAt}>
          {dateFormatter.format(new Date(message.createdAt))} ET
        </time>
      </div>
      <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-6">{message.message}</p>
      <a
        className="mt-4 inline-flex h-9 items-center rounded-md border border-border px-3 text-sm font-medium hover:bg-muted"
        href={replyHref(message)}
      >
        Reply by email
      </a>
    </article>
  );
}

export function ContactMessagesPanel() {
  const [messages, setMessages] = useState<ContactMessage[]>([]);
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
        ? `/api/admin/contact-messages?cursor=${encodeURIComponent(cursor)}`
        : '/api/admin/contact-messages';
      const result = await apiFetch(path, { schema: contactMessageListSchema });
      setMessages((current) => (cursor ? [...current, ...result.items] : result.items));
      setNextCursor(result.nextCursor);
    } catch {
      setError('Could not load contact messages. Refresh this page to retry.');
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
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Contact messages</h1>
        <p className="max-w-3xl text-sm leading-6 text-muted-foreground">
          Everything visitors sent through the website contact form, newest first. Each new message
          is also emailed to the contact inbox with Reply-To set to the visitor.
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
        <output className="text-sm text-muted-foreground">Loading contact messages…</output>
      ) : messages.length === 0 ? (
        <section className="rounded-xl border border-dashed border-border bg-card px-6 py-12 text-center">
          <h2 className="text-base font-semibold">No contact messages yet</h2>
        </section>
      ) : (
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Showing {messages.length} {messages.length === 1 ? 'message' : 'messages'}.
          </p>
          {messages.map((message) => (
            <MessageCard key={message.id} message={message} />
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
          {isLoadingMore ? 'Loading older messages…' : 'Load older messages'}
        </button>
      )}
    </div>
  );
}
