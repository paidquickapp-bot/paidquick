// @polsia:user-owned — admin view of referrers, recent referral earnings and payouts.
'use client';

import { LoaderCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { REFERRED_STATUS_LABELS } from '@/components/custom/referred-people-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { apiFetch } from '@/lib/api-client';
import {
  type AdminReferralReport,
  adminReferralPayoutRunResponseSchema,
  adminReferralReportSchema,
} from '@/lib/contracts/referrals';

function usd(cents: number | null): string {
  if (cents === null) return '—';
  return (cents / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
}

function dateLabel(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? '—'
    : new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' }).format(date);
}

const th = 'px-3 py-2 font-medium';
const td = 'px-3 py-2 align-top';

export function ReferralsAdminReport() {
  const [report, setReport] = useState<AdminReferralReport | null>(null);
  const [error, setError] = useState(false);
  const [running, setRunning] = useState(false);

  const load = useCallback(() => {
    apiFetch('/api/admin/referrals', { schema: adminReferralReportSchema })
      .then((result) => {
        setReport(result);
        setError(false);
      })
      .catch(() => setError(true));
  }, []);

  useEffect(() => load(), [load]);

  async function runPayouts() {
    if (
      !window.confirm(
        'Pay every eligible referrer for this month now? Each person is paid at most once per month.',
      )
    ) {
      return;
    }
    setRunning(true);
    try {
      const result = await apiFetch('/api/admin/referrals/payouts', {
        method: 'POST',
        schema: adminReferralPayoutRunResponseSchema,
      });
      toast.success(
        `${result.periodKey}: ${result.paid} paid, ${result.failed} failed, ${result.skipped} skipped.`,
      );
      if (result.errors[0]) toast.error(result.errors[0]);
      load();
    } catch {
      toast.error('Payout run failed.');
    } finally {
      setRunning(false);
    }
  }

  if (error) {
    return (
      <p className="text-sm text-destructive" role="alert">
        Could not load the referral report.
      </p>
    );
  }
  if (!report) {
    return (
      <p className="text-sm text-muted-foreground" aria-live="polite">
        Loading referral report…
      </p>
    );
  }

  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <CardTitle>Referrers</CardTitle>
            <CardDescription>
              One level only. Earnings are held 30 days; payouts need a $25 available balance.
            </CardDescription>
          </div>
          <Button type="button" onClick={() => void runPayouts()} disabled={running}>
            {running ? <LoaderCircle aria-hidden="true" className="animate-spin" /> : null}
            Run payouts now
          </Button>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {report.referrers.length === 0 ? (
            <p className="text-sm text-muted-foreground">No referrals yet.</p>
          ) : (
            <table className="w-full min-w-[60rem] text-left text-sm">
              <thead>
                <tr className="border-b text-muted-foreground">
                  <th scope="col" className={th}>
                    Referrer
                  </th>
                  <th scope="col" className={th}>
                    Code
                  </th>
                  <th scope="col" className={th}>
                    Referrals
                  </th>
                  <th scope="col" className={th}>
                    Paying
                  </th>
                  <th scope="col" className={th}>
                    Earned
                  </th>
                  <th scope="col" className={th}>
                    Pending
                  </th>
                  <th scope="col" className={th}>
                    Available
                  </th>
                  <th scope="col" className={th}>
                    Paid
                  </th>
                  <th scope="col" className={th}>
                    Payout
                  </th>
                </tr>
              </thead>
              <tbody>
                {report.referrers.map((row) => (
                  <tr key={row.userId} className="border-b last:border-0">
                    <td className={`${td} break-all`}>{row.email}</td>
                    <td className={td}>{row.code ?? '—'}</td>
                    <td className={td}>{row.referrals}</td>
                    <td className={td}>{row.paying}</td>
                    <td className={td}>{usd(row.earnedCents)}</td>
                    <td className={td}>{usd(row.pendingCents)}</td>
                    <td className={td}>{usd(row.availableCents)}</td>
                    <td className={td}>{usd(row.paidCents)}</td>
                    <td className={td}>
                      {row.payoutMethod === 'credit' ? 'Credit' : 'Cash'} · {row.payoutStatus}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Everyone they referred</CardTitle>
          <CardDescription>
            Each referrer and every account that signed up with their link: full name, email, plan
            right now and what it has earned the referrer. Referrers see the same list with first
            name and last initial only.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3">
          {report.referrers.length === 0 ? (
            <p className="text-sm text-muted-foreground">No referrals yet.</p>
          ) : (
            report.referrers.map((row) => (
              <details key={row.userId} className="rounded-xl border border-border">
                <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
                  <span className="break-all font-semibold text-foreground">{row.email}</span>
                  <span className="text-muted-foreground">
                    {row.people.length} referred · {row.paying} paying · {usd(row.earnedCents)}{' '}
                    earned
                  </span>
                </summary>
                <div className="overflow-x-auto border-t border-border">
                  {row.people.length === 0 ? (
                    <p className="px-4 py-3 text-sm text-muted-foreground">No signups yet.</p>
                  ) : (
                    <table className="w-full min-w-[52rem] text-left text-sm">
                      <thead>
                        <tr className="border-b text-muted-foreground">
                          <th scope="col" className={th}>
                            Name
                          </th>
                          <th scope="col" className={th}>
                            Email
                          </th>
                          <th scope="col" className={th}>
                            Joined
                          </th>
                          <th scope="col" className={th}>
                            Plan now
                          </th>
                          <th scope="col" className={th}>
                            Trial ends / last payment
                          </th>
                          <th scope="col" className={th}>
                            Earned referrer
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {row.people.map((person) => {
                          const status = REFERRED_STATUS_LABELS[person.status];
                          return (
                            <tr key={person.id} className="border-b last:border-0">
                              <td className={td}>{person.name || '—'}</td>
                              <td className={`${td} break-all`}>{person.email}</td>
                              <td className={td}>{dateLabel(person.joinedAt)}</td>
                              <td className={td}>
                                <Badge variant={status.tone}>{status.label}</Badge>
                              </td>
                              <td className={td}>
                                {person.status === 'trial' && person.trialEndsAt
                                  ? `Trial ends ${dateLabel(person.trialEndsAt)}`
                                  : person.lastPaymentAt
                                    ? `Paid ${dateLabel(person.lastPaymentAt)}`
                                    : '—'}
                              </td>
                              <td className={td}>{usd(person.earnedCents)}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  )}
                </div>
              </details>
            ))
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recent earnings</CardTitle>
          <CardDescription>Latest 200 ledger entries.</CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {report.earnings.length === 0 ? (
            <p className="text-sm text-muted-foreground">No earnings recorded.</p>
          ) : (
            <table className="w-full min-w-[56rem] text-left text-sm">
              <thead>
                <tr className="border-b text-muted-foreground">
                  <th scope="col" className={th}>
                    Referrer
                  </th>
                  <th scope="col" className={th}>
                    Referred
                  </th>
                  <th scope="col" className={th}>
                    Kind
                  </th>
                  <th scope="col" className={th}>
                    Amount
                  </th>
                  <th scope="col" className={th}>
                    Status
                  </th>
                  <th scope="col" className={th}>
                    Paid at
                  </th>
                  <th scope="col" className={th}>
                    Available
                  </th>
                </tr>
              </thead>
              <tbody>
                {report.earnings.map((row) => (
                  <tr key={row.id} className="border-b last:border-0">
                    <td className={`${td} break-all`}>{row.referrerEmail}</td>
                    <td className={`${td} break-all`}>{row.referredEmail}</td>
                    <td className={td}>{row.kind}</td>
                    <td className={td}>{usd(row.amountCents)}</td>
                    <td className={td}>
                      {row.status}
                      {row.voidReason ? ` (${row.voidReason})` : ''}
                    </td>
                    <td className={td}>{dateLabel(row.occurredAt)}</td>
                    <td className={td}>{dateLabel(row.availableAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Payouts</CardTitle>
          <CardDescription>Cash transfers through Stripe Connect and Pro credit.</CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {report.payouts.length === 0 ? (
            <p className="text-sm text-muted-foreground">No payouts yet.</p>
          ) : (
            <table className="w-full min-w-[56rem] text-left text-sm">
              <thead>
                <tr className="border-b text-muted-foreground">
                  <th scope="col" className={th}>
                    Referrer
                  </th>
                  <th scope="col" className={th}>
                    Month
                  </th>
                  <th scope="col" className={th}>
                    Method
                  </th>
                  <th scope="col" className={th}>
                    Amount
                  </th>
                  <th scope="col" className={th}>
                    Credit
                  </th>
                  <th scope="col" className={th}>
                    Status
                  </th>
                  <th scope="col" className={th}>
                    Error
                  </th>
                </tr>
              </thead>
              <tbody>
                {report.payouts.map((row) => (
                  <tr key={row.id} className="border-b last:border-0">
                    <td className={`${td} break-all`}>{row.email}</td>
                    <td className={td}>{row.periodKey}</td>
                    <td className={td}>{row.method}</td>
                    <td className={td}>{usd(row.amountCents)}</td>
                    <td className={td}>{usd(row.creditCents)}</td>
                    <td className={td}>{row.status}</td>
                    <td className={`${td} max-w-[20rem] break-words text-xs`}>{row.error ?? ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
