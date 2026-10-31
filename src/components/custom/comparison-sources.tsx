// @polsia:user-owned — price-check note and source links for comparison pages.

import Link from 'next/link';
import type { ComparisonSource } from '@/lib/comparison/content';

const linkClassName =
  'block w-full break-words px-3 py-2.5 text-primary underline-offset-4 hover:bg-muted/60 hover:underline';

export function ComparisonSources({
  disclaimer,
  sources,
}: {
  disclaimer: string;
  sources: readonly ComparisonSource[];
}) {
  return (
    <aside className="space-y-4 rounded-2xl border border-border bg-muted/30 p-5 text-sm sm:p-6">
      <p className="font-medium leading-6 text-foreground">{disclaimer}</p>
      <div className="w-full">
        <h2 className="font-semibold text-foreground">Sources</h2>
        <ul className="mt-2 w-full divide-y divide-border rounded-lg border border-border/70 leading-6">
          {sources.map((source) => (
            <li key={source.href} className="w-full">
              {source.href.startsWith('/') ? (
                <Link className={linkClassName} href={source.href}>
                  {source.label}
                </Link>
              ) : (
                <a className={linkClassName} href={source.href} target="_blank" rel="noreferrer">
                  {source.label}
                </a>
              )}
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}
