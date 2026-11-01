// @polsia:user-owned — "People you referred": every account that signed up with the member's link,
// its plan status and what it has earned them. Names show as first name + last initial.
'use client';

import { DashboardCard } from '@/components/custom/dashboard/dashboard-card';
import { Badge } from '@/components/ui/badge';
import { formatReferralUsd } from '@/lib/business/referrals-rules';
import type { ReferredPersonStatus, ReferredPersonView } from '@/lib/contracts/referrals';

export const REFERRED_STATUS_LABELS: Record<
  ReferredPersonStatus,
  { label: string; tone: 'default' | 'secondary' | 'outline'; hint: string }
> = {
  paying_monthly: {
    label: 'Pro monthly',
    tone: 'default',
    hint: 'You earn $2 each month they pay',
  },
  paying_yearly: { label: 'Pro yearly', tone: 'default', hint: 'You earned $10 for the year' },
  trial: { label: 'Free trial', tone: 'secondary', hint: 'You earn once they pay for Pro' },
  free: { label: 'Free plan', tone: 'outline', hint: 'Not on Pro yet' },
  stopped: { label: 'Pro ended', tone: 'outline', hint: 'Earnings stopped when Pro ended' },
};

const dateFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});

export function formatReferralDate(value: string | null): string {
  return value ? dateFormat.format(new Date(value)) : '—';
}

function detail(person: ReferredPersonView): string {
  if (person.status === 'trial' && person.trialEndsAt) {
    return `Trial ends ${formatReferralDate(person.trialEndsAt)}`;
  }
  if (person.lastPaymentAt) return `Last payment ${formatReferralDate(person.lastPaymentAt)}`;
  return REFERRED_STATUS_LABELS[person.status].hint;
}

export function ReferredPeopleCard({ people }: { people: ReferredPersonView[] }) {
  return (
    <DashboardCard
      title="People you referred"
      description="Everyone who signed up with your link, their plan right now, and what each one has earned you. Names show as first name and last initial to protect their privacy."
    >
      {people.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">
          No signups yet. When someone creates an account with your link, they show up here.
        </p>
      ) : (
        <>
          {/* Phones: stacked cards */}
          <ul className="grid gap-2 md:hidden">
            {people.map((person) => {
              const status = REFERRED_STATUS_LABELS[person.status];
              return (
                <li
                  key={person.id}
                  className="grid gap-1.5 rounded-xl border border-border/80 bg-card p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-semibold text-foreground">
                      {person.displayName}
                    </span>
                    <Badge variant={status.tone}>{status.label}</Badge>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                    <span>Joined {formatReferralDate(person.joinedAt)}</span>
                    <span className="font-semibold tabular-nums text-foreground">
                      {formatReferralUsd(person.earnedCents)} earned
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">{detail(person)}</p>
                </li>
              );
            })}
          </ul>

          {/* Larger screens: table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-muted-foreground">
                <tr className="border-b border-border">
                  <th scope="col" className="py-2 pr-3 font-medium">
                    Name
                  </th>
                  <th scope="col" className="py-2 pr-3 font-medium">
                    Joined
                  </th>
                  <th scope="col" className="py-2 pr-3 font-medium">
                    Plan now
                  </th>
                  <th scope="col" className="py-2 pr-3 font-medium">
                    Details
                  </th>
                  <th scope="col" className="py-2 text-right font-medium">
                    You earned
                  </th>
                </tr>
              </thead>
              <tbody>
                {people.map((person) => {
                  const status = REFERRED_STATUS_LABELS[person.status];
                  return (
                    <tr key={person.id} className="border-b border-border/60 last:border-0">
                      <td className="py-2.5 pr-3 font-medium text-foreground">
                        {person.displayName}
                      </td>
                      <td className="py-2.5 pr-3 text-muted-foreground">
                        {formatReferralDate(person.joinedAt)}
                      </td>
                      <td className="py-2.5 pr-3">
                        <Badge variant={status.tone}>{status.label}</Badge>
                      </td>
                      <td className="py-2.5 pr-3 text-muted-foreground">{detail(person)}</td>
                      <td className="py-2.5 text-right font-semibold tabular-nums text-foreground">
                        {formatReferralUsd(person.earnedCents)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            “You earned” includes pending earnings still in the 30-day hold. Refunded or disputed
            payments are removed.
          </p>
        </>
      )}
    </DashboardCard>
  );
}
