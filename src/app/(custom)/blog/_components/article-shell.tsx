// @polsia:user-owned — shared layout for PaidQuick blog articles (same look as the older posts).
import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArticleStructuredData } from '@/components/custom/seo/structured-data';

export const articleLinkClass =
  'font-semibold text-primary underline decoration-primary/30 underline-offset-4 transition-colors hover:text-primary/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2';

/** Trade templates linked from every article (internal links to the pages we want to rank). */
const TRADE_TEMPLATE_LINKS = [
  { label: 'Lawn care', href: '/invoice-template/lawn-care' },
  { label: 'Landscaping', href: '/invoice-template/landscaping' },
  { label: 'Cleaning', href: '/invoice-template/cleaning' },
  { label: 'Handyman', href: '/invoice-template/handyman' },
  { label: 'Painting', href: '/invoice-template/painting' },
  { label: 'General contractor', href: '/invoice-template/general-contractor' },
  { label: 'Pressure washing', href: '/invoice-template/pressure-washing' },
  { label: 'Electrician', href: '/invoice-template/electrician' },
  { label: 'Pest control', href: '/invoice-template/pest-control' },
  { label: 'All templates', href: '/invoice-templates' },
];

export function ArticleShell({
  eyebrow,
  title,
  description,
  path,
  dek,
  lead,
  contents,
  ctaTitle,
  ctaBody,
  ctaHref = '/invoice',
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  path: string;
  dek: string;
  lead: ReactNode;
  contents: { label: string; id: string }[];
  ctaTitle: string;
  ctaBody: string;
  /** CTA link; defaults to the free invoice. Pass a UTM-tagged /invoice link per article. */
  ctaHref?: string;
  children: ReactNode;
}) {
  return (
    <main className="blog-page overflow-x-clip bg-background text-foreground">
      <ArticleStructuredData headline={title} description={description} path={path} />
      <article className="mx-auto max-w-4xl px-4 py-16 sm:px-8 sm:py-24">
        <header className="mx-auto max-w-3xl border-b border-border pb-12 text-center sm:pb-16">
          <p className="mb-5 text-xs font-bold uppercase tracking-[0.2em] text-primary">
            {eyebrow}
          </p>
          <h1 className="font-display text-4xl leading-[1.05] tracking-tight text-balance sm:text-6xl">
            {title}
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-muted-foreground sm:text-xl">
            {dek}
          </p>
        </header>

        <div className="mx-auto mt-12 max-w-3xl">
          <div className="space-y-5 text-lg leading-8 sm:text-xl sm:leading-9">{lead}</div>

          <nav
            aria-label="In this article"
            className="my-12 rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8"
          >
            <h2 className="font-display text-2xl tracking-tight">In this article</h2>
            <ol className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
              {contents.map((item) => (
                <li key={item.id}>
                  <a href={`#${item.id}`} className={articleLinkClass}>
                    {item.label}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <div className="space-y-12 text-base leading-8 sm:text-lg sm:leading-9">{children}</div>

          <nav
            aria-label="Invoice templates by trade"
            className="mt-14 rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8"
          >
            <h2 className="font-display text-2xl tracking-tight">Invoice templates by trade</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Each one opens the free invoice maker with that trade's typical line items.
            </p>
            <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
              {TRADE_TEMPLATE_LINKS.map((template) => (
                <li key={template.href}>
                  <Link href={template.href} className={articleLinkClass}>
                    {template.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <footer className="mt-16 rounded-3xl bg-primary p-8 text-primary-foreground sm:mt-20 sm:p-12">
            <h2 className="font-display text-3xl leading-tight tracking-tight sm:text-4xl">
              {ctaTitle}
            </h2>
            <p className="mt-4 max-w-2xl text-base leading-7 text-primary-foreground/85 sm:text-lg">
              {ctaBody}
            </p>
            <Link
              href={ctaHref}
              className="mt-7 inline-flex rounded-full bg-background px-6 py-3 font-semibold text-foreground transition-colors hover:bg-background/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-primary"
            >
              Create your free invoice
            </Link>
            <p className="mt-4 text-sm text-primary-foreground/80">
              Free, unlimited invoices. Instant PDF. No signup.
            </p>
          </footer>
        </div>
      </article>
    </main>
  );
}

export function ArticleSection({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="font-display text-3xl leading-tight tracking-tight sm:text-4xl">
        {title}
      </h2>
      <div className="mt-5 space-y-5">{children}</div>
    </section>
  );
}

export function ArticleList({ items }: { items: ReactNode[] }) {
  return (
    <ul className="list-disc space-y-2 pl-6 marker:text-primary">
      {items.map((item, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: static article content
        <li key={index}>{item}</li>
      ))}
    </ul>
  );
}
