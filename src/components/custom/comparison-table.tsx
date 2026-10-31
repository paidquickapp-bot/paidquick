// @polsia:user-owned — comparison display. Restyle or replace it freely, while
// preserving accessible column/row relationships and a text label for the
// featured option. Edit claims in src/lib/comparison/content.ts.
import { Check, Minus } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';
import type { ComparisonContent, ComparisonValue } from '@/modules/comparison-page/types';

function displayValue(value: ComparisonValue | undefined) {
  if (value === true) {
    return (
      <span className="inline-flex items-center gap-2 font-medium text-foreground">
        <span className="flex size-6 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Check className="size-3.5" aria-hidden="true" />
        </span>
        Yes
      </span>
    );
  }
  if (value === false || value === undefined) {
    return (
      <span className="inline-flex items-center gap-2 text-muted-foreground">
        <span className="flex size-6 items-center justify-center rounded-full bg-muted">
          <Minus className="size-3.5" aria-hidden="true" />
        </span>
        No
      </span>
    );
  }
  return <span className="font-medium text-foreground">{value}</span>;
}

function columnClassName(column: ComparisonContent['columns'][number]): string | undefined {
  return column.featured ? 'bg-primary/[0.045]' : undefined;
}

type MobileLayout = 'by-feature' | 'by-product';

function ProductCards({ content }: { content: ComparisonContent }) {
  return (
    <div className="space-y-4 border-t p-4 lg:hidden">
      {content.columns.map((column) => (
        <article
          key={column.id}
          aria-labelledby={`comparison-card-${column.id}`}
          className={cn(
            'rounded-xl border bg-background p-4',
            column.featured && 'border-primary/40 bg-primary/[0.045]',
          )}
        >
          <div className="flex flex-wrap items-center gap-2">
            <h3 id={`comparison-card-${column.id}`} className="text-lg font-semibold">
              {column.name}
            </h3>
            {column.featured ? <Badge variant="outline">{column.badge ?? 'Featured'}</Badge> : null}
          </div>
          {column.description ? (
            <p className="mt-1 text-sm leading-6 text-muted-foreground">{column.description}</p>
          ) : null}
          <dl className="mt-3 divide-y divide-border/70">
            {content.groups.flatMap((group) =>
              group.rows.map((row) => (
                <div
                  key={`${group.label}-${row.label}`}
                  className="grid grid-cols-1 gap-1 py-2.5 min-[420px]:grid-cols-[minmax(0,10rem)_minmax(0,1fr)] min-[420px]:gap-3"
                >
                  <dt className="text-xs font-semibold text-muted-foreground">{row.label}</dt>
                  <dd className="text-sm leading-6">{displayValue(row.values[column.id])}</dd>
                </div>
              )),
            )}
          </dl>
        </article>
      ))}
    </div>
  );
}

export function ComparisonTable({
  content,
  mobileLayout = 'by-feature',
}: {
  content: ComparisonContent;
  /** Phones: one card per feature (good for 2 products) or one card per product. */
  mobileLayout?: MobileLayout;
}) {
  const manyColumns = content.columns.length > 3;
  return (
    <section className="flex flex-col gap-6" aria-labelledby="comparison-heading">
      <div className="rounded-2xl border bg-card shadow-sm">
        <div className="flex flex-col gap-1 border-b px-5 py-5 sm:flex-row sm:items-end sm:justify-between sm:px-6">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-primary">
              Detailed breakdown
            </p>
            <h2 id="comparison-heading" className="mt-1 text-xl font-semibold tracking-tight">
              Compare what matters
            </h2>
          </div>
          <p className="text-sm text-muted-foreground lg:hidden">
            {mobileLayout === 'by-product'
              ? 'One card per app below'
              : 'Compare each feature by product below'}
          </p>
        </div>

        <section
          className="hidden overflow-x-auto lg:block"
          aria-label="Scrollable product comparison table"
        >
          <Table className={manyColumns ? 'min-w-[1040px] table-fixed' : 'min-w-[820px]'}>
            <TableCaption className="sr-only">{content.tableCaption}</TableCaption>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className={cn('h-14 px-5 sm:px-6', manyColumns ? 'w-44' : 'w-[31%]')}>
                  {manyColumns ? 'Compare' : 'Capability'}
                </TableHead>
                {content.columns.map((column) => (
                  <TableHead
                    key={column.id}
                    scope="col"
                    className={cn(
                      'h-auto px-4 py-3 text-sm text-foreground',
                      manyColumns ? 'whitespace-normal' : 'min-w-44',
                      columnClassName(column),
                    )}
                  >
                    <div className="flex flex-col items-start gap-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span>{column.name}</span>
                        {column.featured ? (
                          <Badge variant="outline">{column.badge ?? 'Featured'}</Badge>
                        ) : null}
                      </div>
                      {column.description ? (
                        <span className="text-xs font-normal leading-5 text-muted-foreground">
                          {column.description}
                        </span>
                      ) : null}
                    </div>
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {content.groups.flatMap((group) => [
                <TableRow key={`${group.label}-heading`} className="bg-muted/40 hover:bg-muted/40">
                  <TableHead
                    colSpan={content.columns.length + 1}
                    scope="colgroup"
                    className="h-11 px-5 text-xs font-semibold uppercase tracking-[0.16em] text-foreground sm:px-6"
                  >
                    {group.label}
                  </TableHead>
                </TableRow>,
                ...group.rows.map((row) => (
                  <TableRow key={`${group.label}-${row.label}`} className="hover:bg-muted/25">
                    <TableHead
                      scope="row"
                      className="h-auto whitespace-normal px-5 py-5 align-middle text-foreground sm:px-6"
                    >
                      <span>{row.label}</span>
                      {row.description ? (
                        <span className="mt-1 block max-w-xs text-xs font-normal leading-5 text-muted-foreground">
                          {row.description}
                        </span>
                      ) : null}
                    </TableHead>
                    {content.columns.map((column) => (
                      <TableCell
                        key={column.id}
                        className={cn(
                          'px-4 py-5 align-middle',
                          manyColumns && 'whitespace-normal align-top text-sm leading-6',
                          columnClassName(column),
                        )}
                      >
                        {displayValue(row.values[column.id])}
                      </TableCell>
                    ))}
                  </TableRow>
                )),
              ])}
            </TableBody>
          </Table>
        </section>

        {mobileLayout === 'by-product' ? (
          <ProductCards content={content} />
        ) : (
          <div className="space-y-6 border-t p-4 lg:hidden">
            <p className="rounded-lg bg-primary/[0.045] p-3 text-sm leading-6 text-foreground">
              <strong>PaidQuick</strong> is the featured option in this comparison.
            </p>
            {content.groups.map((group) => (
              <section key={group.label}>
                <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-foreground">
                  {group.label}
                </h3>
                <div className="mt-3 space-y-3">
                  {group.rows.map((row) => (
                    <article
                      key={`${group.label}-${row.label}`}
                      className="rounded-xl border bg-background p-4"
                    >
                      <h4 className="font-semibold text-foreground">{row.label}</h4>
                      {row.description ? (
                        <p className="mt-1 text-xs leading-5 text-muted-foreground">
                          {row.description}
                        </p>
                      ) : null}
                      <dl className="mt-3 space-y-3">
                        {content.columns.map((column) => (
                          <div
                            key={column.id}
                            className={cn(
                              'rounded-lg border border-border/70 p-3',
                              column.featured && 'bg-primary/[0.045]',
                            )}
                          >
                            <dt className="text-xs font-semibold text-foreground">{column.name}</dt>
                            <dd className="mt-1.5 text-sm leading-6">
                              {displayValue(row.values[column.id])}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    </article>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
