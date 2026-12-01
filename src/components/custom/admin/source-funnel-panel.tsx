// @polsia:user-owned — admin "Funnel by source": first-touch source and utm tags per person.
'use client';

import { Panel } from '@/components/custom/app-ui/panel';
import type { SourceFunnelRow } from '@/lib/contracts/product-events';

const th = 'px-3 py-2 text-left font-medium text-muted-foreground';
const num = 'px-3 py-2 text-right tabular-nums';

function tag(value: string | null) {
  return value ? (
    <span className="break-all">{value}</span>
  ) : (
    <span className="text-muted-foreground">—</span>
  );
}

export function SourceFunnelPanel({ rows }: { rows: readonly SourceFunnelRow[] }) {
  return (
    <Panel
      title="Funnel by source"
      description="Each person counts once, in their first known source: the first tagged link (utm tags, ad click ids) or, without tags, the app or site they came from. Columns are distinct people in this date range who visited, started an invoice, downloaded a PDF, signed up and started a trial. Rows with the same source but different utm_campaign (for example es-trades links, fbgroup, profile-post) are listed separately."
    >
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">No visits in this range.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[48rem] text-sm">
            <thead>
              <tr className="border-b border-border">
                <th scope="col" className={th}>
                  Source
                </th>
                <th scope="col" className={th}>
                  utm_source
                </th>
                <th scope="col" className={th}>
                  utm_medium
                </th>
                <th scope="col" className={th}>
                  utm_campaign
                </th>
                <th scope="col" className={`${th} text-right`}>
                  Visitors
                </th>
                <th scope="col" className={`${th} text-right`}>
                  Invoice started
                </th>
                <th scope="col" className={`${th} text-right`}>
                  PDF downloaded
                </th>
                <th scope="col" className={`${th} text-right`}>
                  Sign-ups
                </th>
                <th scope="col" className={`${th} text-right`}>
                  Trials
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr
                  key={[row.source, row.utmSource, row.utmMedium, row.utmCampaign].join('|')}
                  className="border-b border-border/60 last:border-0"
                >
                  <td className="px-3 py-2 font-medium text-foreground">{row.source}</td>
                  <td className="px-3 py-2">{tag(row.utmSource)}</td>
                  <td className="px-3 py-2">{tag(row.utmMedium)}</td>
                  <td className="px-3 py-2">{tag(row.utmCampaign)}</td>
                  <td className={num}>{row.visitors}</td>
                  <td className={num}>{row.invoiceStarted}</td>
                  <td className={num}>{row.pdfDownloaded}</td>
                  <td className={num}>{row.signups}</td>
                  <td className={num}>{row.trials}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-xs text-muted-foreground">
            Only events inside the date range are used, so someone who first came before the range
            is listed under the first source seen inside it. Up to 60 rows, sorted by sign-ups, then
            PDFs, then visitors. The Signup report uses the same first-touch rule.
          </p>
        </div>
      )}
    </Panel>
  );
}
