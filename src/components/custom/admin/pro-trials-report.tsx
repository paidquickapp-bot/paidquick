// @polsia:user-owned — admin-only Pro trial reporting view.
'use client';

import { LoaderCircle, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { apiFetch } from '@/lib/api-client';
import { type ProTrialReport, proTrialReportSchema } from '@/lib/contracts/pro-trial-admin';

function dateLabel(value: string | null): string {
  return value
    ? new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' }).format(new Date(value))
    : 'Not converted';
}

export function ProTrialsReport() {
  const [report, setReport] = useState<ProTrialReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      setReport(await apiFetch('/api/admin/pro-trials', { schema: proTrialReportSchema }));
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <div className="flex min-h-56 items-center justify-center gap-2 text-sm text-muted-foreground">
        <LoaderCircle
          className="size-4 animate-spin motion-reduce:animate-none"
          aria-hidden="true"
        />
        Loading trial activity…
      </div>
    );
  }
  if (error || !report) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Trial report unavailable</CardTitle>
          <CardDescription>Only admins can view trial account activity.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button type="button" variant="outline" onClick={() => void load()}>
            <RefreshCw aria-hidden="true" /> Try again
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-6">
      <section className="grid gap-3 sm:grid-cols-3" aria-label="Trial totals">
        <Metric label="Trial starts" value={report.starts.toLocaleString('en-US')} />
        <Metric
          label="Trial-to-paid conversion"
          value={`${report.conversionRatePercent.toFixed(1)}%`}
          detail={`${report.conversions} converted`}
        />
        <Metric label="Reached 10-send cap" value={report.reachedSendCap.toLocaleString('en-US')} />
      </section>
      <Card>
        <CardHeader>
          <CardTitle>Underlying trial activity</CardTitle>
          <CardDescription>
            Each row corresponds to a stored trial and its conversion or send-cap activity.
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full min-w-[44rem] text-left text-sm">
            <thead>
              <tr className="border-b text-muted-foreground">
                <th scope="col" className="px-3 py-2 font-medium">
                  Account
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Started
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Ends
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Sends
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Converted
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Cap
                </th>
              </tr>
            </thead>
            <tbody>
              {report.rows.map((row) => (
                <tr key={row.id} className="border-b last:border-0">
                  <td className="break-all px-3 py-3">{row.email}</td>
                  <td className="whitespace-nowrap px-3 py-3">{dateLabel(row.startedAt)}</td>
                  <td className="whitespace-nowrap px-3 py-3">{dateLabel(row.endsAt)}</td>
                  <td className="px-3 py-3">{row.sendCount} / 10</td>
                  <td className="whitespace-nowrap px-3 py-3">{dateLabel(row.convertedAt)}</td>
                  <td className="px-3 py-3">{row.reachedSendCap ? 'Reached' : 'Not reached'}</td>
                </tr>
              ))}
              {report.rows.length === 0 ? (
                <tr>
                  <td className="px-3 py-6 text-center text-muted-foreground" colSpan={6}>
                    No trial activity recorded.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}

function Metric({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardDescription>{label}</CardDescription>
        <CardTitle className="text-2xl">{value}</CardTitle>
      </CardHeader>
      {detail ? (
        <CardContent className="pt-0 text-sm text-muted-foreground">{detail}</CardContent>
      ) : null}
    </Card>
  );
}
