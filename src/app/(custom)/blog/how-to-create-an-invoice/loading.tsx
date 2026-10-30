// @polsia:user-owned
export default function InvoiceGuideLoading() {
  return (
    <main className="blog-page bg-background text-foreground" aria-busy="true">
      <article
        aria-label="Loading invoice guide"
        className="mx-auto max-w-4xl px-5 py-16 sm:px-8 sm:py-24"
      >
        <div className="mx-auto max-w-3xl space-y-6 border-b border-border pb-12 text-center sm:pb-16">
          <output className="text-sm font-semibold text-primary">Loading invoice guide…</output>
          <div className="mx-auto h-16 max-w-2xl animate-pulse rounded bg-muted motion-reduce:animate-none" />
          <div className="mx-auto h-12 max-w-xl animate-pulse rounded bg-muted motion-reduce:animate-none" />
        </div>
        <div className="mx-auto mt-12 max-w-3xl space-y-5">
          <div className="h-6 animate-pulse rounded bg-muted motion-reduce:animate-none" />
          <div className="h-6 max-w-4xl animate-pulse rounded bg-muted motion-reduce:animate-none" />
        </div>
      </article>
    </main>
  );
}
