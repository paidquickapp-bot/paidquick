// @polsia:user-owned — admin "Top pages": views by landing page, English vs Spanish, and source.
'use client';

import { MetricCard, MetricGrid } from '@/components/custom/app-ui/metrics';
import { Panel } from '@/components/custom/app-ui/panel';
import type { ProductPageReport } from '@/lib/contracts/product-events';

const th = 'px-3 py-2 text-left font-medium text-muted-foreground';
const td = 'px-3 py-2 tabular-nums';

function share(part: number, total: number): string {
  if (total === 0) return '0%';
  return `${Math.round((part / total) * 100)}%`;
}

export function ProductPagesPanel({ pages }: { pages: ProductPageReport }) {
  const { en, es } = pages.languages;
  const totalVisitors = en.visitors + es.visitors;
  const spanishPages = pages.top.filter((page) => page.language === 'es');

  return (
    <>
      <MetricGrid label="English and Spanish pages">
        <MetricCard
          label="Spanish pages (/es…)"
          value={es.visitors.toLocaleString('en-US')}
          detail={`visitors · ${es.views.toLocaleString('en-US')} page views · ${share(es.visitors, totalVisitors)} of visitors`}
        />
        <MetricCard
          label="English pages"
          value={en.visitors.toLocaleString('en-US')}
          detail={`visitors · ${en.views.toLocaleString('en-US')} page views · ${share(en.visitors, totalVisitors)} of visitors`}
        />
      </MetricGrid>

      <Panel
        title="Top pages"
        description="The page each visit landed on, in this date range. Spanish pages are the ones under /es. Someone using the Spanish menu on an English page counts as English."
      >
        {pages.top.length === 0 ? (
          <p className="text-sm text-muted-foreground">No page views in this range.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[32rem] text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th scope="col" className={th}>
                    Page
                  </th>
                  <th scope="col" className={th}>
                    Language
                  </th>
                  <th scope="col" className={`${th} text-right`}>
                    Visitors
                  </th>
                  <th scope="col" className={`${th} text-right`}>
                    Views
                  </th>
                </tr>
              </thead>
              <tbody>
                {pages.top.map((page) => (
                  <tr key={page.path} className="border-b border-border/60 last:border-0">
                    <td className="px-3 py-2 font-medium text-foreground">{page.path}</td>
                    <td className="px-3 py-2">
                      {page.language === 'es' ? (
                        <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
                          Spanish
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground">English</span>
                      )}
                    </td>
                    <td className={`${td} text-right`}>{page.visitors}</td>
                    <td className={`${td} text-right`}>{page.views}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {spanishPages.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">
                No Spanish page is in the top {pages.top.length} for this range.
              </p>
            ) : null}
          </div>
        )}
      </Panel>

      <Panel
        title="Where visitors came from"
        description="First from the tracking tags on the link (ads add ttclid, fbclid or gclid/gbraid/wbraid; other links can add utm_source). Without a tag, from the app the link was opened in (TikTok, Facebook, Instagram) or the referring site; these show as (no ad tag), for example organic posts, bio links and group posts. Visitors counts people who started a session, so it can be higher than page views. App and referrer detection started Nov 3, 2026; older untagged visits show as Direct / unknown."
      >
        {pages.sources.length === 0 ? (
          <p className="text-sm text-muted-foreground">No page views in this range.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[32rem] text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th scope="col" className={th}>
                    Source
                  </th>
                  <th scope="col" className={`${th} text-right`}>
                    Visitors
                  </th>
                  <th scope="col" className={`${th} text-right`}>
                    Views
                  </th>
                  <th scope="col" className={`${th} text-right`}>
                    Spanish-page visitors
                  </th>
                </tr>
              </thead>
              <tbody>
                {pages.sources.map((source) => (
                  <tr key={source.source} className="border-b border-border/60 last:border-0">
                    <td className="px-3 py-2 font-medium text-foreground">{source.source}</td>
                    <td className={`${td} text-right`}>{source.visitors}</td>
                    <td className={`${td} text-right`}>{source.views}</td>
                    <td className={`${td} text-right`}>{source.spanishVisitors}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 text-xs text-muted-foreground">
              Google is split three ways: Google Ads (ad click id or paid tag), Google organic
              search (untagged visit from a google.* search page) and Google (other: Gmail, Docs,
              Discover, the Google app, untagged google links). For organic search, Search Console
              is the reference.
            </p>
          </div>
        )}
      </Panel>
    </>
  );
}
