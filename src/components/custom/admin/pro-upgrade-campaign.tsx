// @polsia:user-owned — admin-only client island for campaign review and send.
'use client';

import { LoaderCircle, MailCheck, RefreshCw, Send, ShieldAlert } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { EmptyState } from '@/components/custom/app-ui/empty-state';
import { MetricCard, MetricGrid } from '@/components/custom/app-ui/metrics';
import { PageHeader } from '@/components/custom/app-ui/page-header';
import { Panel } from '@/components/custom/app-ui/panel';
import { StatusBadge } from '@/components/custom/app-ui/status-badge';
import { Button } from '@/components/ui/button';
import { apiFetch } from '@/lib/api-client';
import {
  type CampaignRecipient,
  type ProUpgradeCampaign as ProUpgradeCampaignData,
  proUpgradeCampaignSchema,
} from '@/lib/contracts/pro-upgrade-campaign';

function errorKind(cause: unknown): 'unauthorized' | 'forbidden' | 'failed' {
  const detail =
    cause instanceof Error && cause.cause && typeof cause.cause === 'object'
      ? String((cause.cause as { error?: unknown }).error ?? '')
      : '';
  if (detail.toLowerCase().includes('unauthorized')) return 'unauthorized';
  if (detail.toLowerCase().includes('forbidden')) return 'forbidden';
  return 'failed';
}

function planLabel(plan: CampaignRecipient['plan']): string {
  return {
    free: 'Free',
    pro_trial: 'Pro trial',
    paying_pro: 'Paying Pro',
    unavailable: 'Unavailable',
  }[plan];
}

function statusTone(status: CampaignRecipient['status']) {
  if (status === 'sent') return 'positive' as const;
  if (status === 'failed') return 'critical' as const;
  if (status === 'suppressed') return 'warning' as const;
  return 'neutral' as const;
}

function usageLabel(recipient: CampaignRecipient): string {
  const guest = `${recipient.pdfUsage.guest.used} used / ${recipient.pdfUsage.guest.reserved} reserved`;
  const signedIn = recipient.pdfUsage.signedIn.map(
    (usage) => `${usage.used} used / ${usage.reserved} reserved`,
  );
  return signedIn.length ? `Guest ${guest}; signed-in ${signedIn.join(', ')}` : `Guest ${guest}`;
}

function consentLabel(recipient: CampaignRecipient): string {
  if (recipient.unsubscribed) return 'Unsubscribed';
  if (recipient.affirmativeConsent) return 'Affirmative guest consent';
  return 'No affirmative consent';
}

export function ProUpgradeCampaign() {
  const [campaign, setCampaign] = useState<ProUpgradeCampaignData | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [reviewed, setReviewed] = useState(false);
  const [error, setError] = useState<'unauthorized' | 'forbidden' | 'failed' | null>(null);

  const loadPreview = useCallback(async () => {
    setLoading(true);
    setError(null);
    setReviewed(false);
    try {
      const next = await apiFetch('/api/admin/pro-upgrade-campaign', {
        schema: proUpgradeCampaignSchema,
      });
      setCampaign(next);
    } catch (cause) {
      setError(errorKind(cause));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPreview();
  }, [loadPreview]);

  async function sendCampaign() {
    if (!campaign || !reviewed) return;
    setSending(true);
    setError(null);
    try {
      const result = await apiFetch('/api/admin/pro-upgrade-campaign', {
        method: 'POST',
        body: JSON.stringify({ campaignId: campaign.campaignId, reviewed: true }),
        schema: proUpgradeCampaignSchema,
      });
      setCampaign(result);
      setReviewed(false);
    } catch (cause) {
      setError(errorKind(cause));
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="app-ui" data-density="compact">
      <PageHeader
        title="Pro upgrade campaign"
        description="Private owner workflow. Previewing and refreshing never sends email. Only the separate reviewed send action can authorize delivery."
        actions={
          <Button
            type="button"
            variant="outline"
            onClick={() => void loadPreview()}
            disabled={loading || sending}
          >
            <RefreshCw
              className={loading ? 'animate-spin motion-reduce:animate-none' : undefined}
              aria-hidden="true"
            />
            Refresh preview
          </Button>
        }
      />

      {loading && !campaign ? (
        <div className="flex min-h-48 items-center justify-center rounded-xl border border-border bg-card">
          <p className="flex items-center gap-2 text-sm text-muted-foreground" aria-live="polite">
            <LoaderCircle
              className="size-4 animate-spin motion-reduce:animate-none"
              aria-hidden="true"
            />
            Building a no-send preview…
          </p>
        </div>
      ) : error ? (
        <Panel
          title={
            error === 'forbidden'
              ? 'Admin access required'
              : error === 'unauthorized'
                ? 'Sign in required'
                : 'Campaign unavailable'
          }
        >
          <p className="text-sm text-muted-foreground" role="alert">
            {error === 'forbidden'
              ? 'Your account is signed in but does not have permission to view this campaign.'
              : error === 'unauthorized'
                ? 'Sign in with an authorized admin account to view this private campaign.'
                : 'The preview could not be loaded. No email was sent.'}
          </p>
          {error === 'failed' ? (
            <Button
              type="button"
              variant="outline"
              className="mt-4"
              onClick={() => void loadPreview()}
            >
              Try again
            </Button>
          ) : null}
        </Panel>
      ) : campaign ? (
        <>
          <MetricGrid label="Campaign review totals">
            <MetricCard
              label="Recipients"
              value={campaign.summary.total.toLocaleString('en-US')}
              detail="One row per normalized email"
            />
            <MetricCard
              label="Eligible"
              value={campaign.summary.eligible.toLocaleString('en-US')}
              detail="Free + affirmative consent"
            />
            <MetricCard
              label="Excluded"
              value={campaign.summary.excluded.toLocaleString('en-US')}
              detail="No send attempted"
            />
            <MetricCard
              label="Suppressed"
              value={campaign.summary.suppressed.toLocaleString('en-US')}
              detail="Unsubscribed"
            />
          </MetricGrid>

          <Panel
            title="Exact recipient snapshot"
            description="Every normalized email is shown, including excluded records. PDF usage is context only; reaching the three-PDF allowance never grants marketing consent."
          >
            {campaign.recipients.length === 0 ? (
              <EmptyState
                title="No invoice audience records"
                description="There are no guest invoice or signed-in User records to review."
                icon={<ShieldAlert className="size-5" />}
              />
            ) : (
              <div className="overflow-x-auto rounded-lg border border-border">
                <table className="w-full min-w-[1180px] text-left text-sm">
                  <caption className="sr-only">Pro upgrade campaign recipient review</caption>
                  <thead className="bg-muted text-muted-foreground">
                    <tr>
                      <th scope="col" className="p-3 font-medium">
                        Normalized email
                      </th>
                      <th scope="col" className="p-3 font-medium">
                        Source
                      </th>
                      <th scope="col" className="p-3 font-medium">
                        Plan / eligibility
                      </th>
                      <th scope="col" className="p-3 font-medium">
                        PDF usage / limit
                      </th>
                      <th scope="col" className="p-3 font-medium">
                        Consent / unsubscribe
                      </th>
                      <th scope="col" className="p-3 font-medium">
                        Result
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {campaign.recipients.map((recipient) => (
                      <tr key={recipient.id} className="border-t border-border align-top">
                        <td className="p-3 font-medium text-foreground">{recipient.email}</td>
                        <td className="p-3 capitalize text-muted-foreground">
                          {recipient.source.replaceAll('_', ' ')}
                        </td>
                        <td className="p-3">
                          <div>{planLabel(recipient.plan)}</div>
                          <div className="mt-1">
                            <StatusBadge tone={recipient.eligible ? 'positive' : 'warning'}>
                              {recipient.eligible ? 'Eligible' : 'Excluded'}
                            </StatusBadge>
                          </div>
                          {recipient.exclusionReason ? (
                            <p className="mt-2 max-w-xs text-xs text-muted-foreground">
                              {recipient.exclusionReason}
                            </p>
                          ) : null}
                        </td>
                        <td className="p-3 text-xs text-muted-foreground">
                          {usageLabel(recipient)} / {recipient.pdfUsage.limit} limit
                        </td>
                        <td className="p-3">
                          <div>{consentLabel(recipient)}</div>
                          <div className="mt-1 text-xs text-muted-foreground">
                            {recipient.consentState.replaceAll('_', ' ')}
                          </div>
                        </td>
                        <td className="p-3">
                          <StatusBadge tone={statusTone(recipient.status)}>
                            {recipient.status}
                          </StatusBadge>
                          {recipient.resultReason ? (
                            <p className="mt-2 max-w-xs text-xs text-muted-foreground">
                              {recipient.resultReason}
                            </p>
                          ) : null}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>

          <Panel
            title={campaign.status === 'completed' ? 'Campaign results' : 'Owner authorization'}
            description={
              campaign.status === 'completed'
                ? 'Results are stored with the campaign and distinguish sent, excluded, suppressed, and failed recipients.'
                : 'Review the complete snapshot above, then check the confirmation and press the separate send action. No other path sends this campaign.'
            }
          >
            {campaign.status === 'completed' ? (
              <MetricGrid label="Durable send results">
                <MetricCard label="Sent" value={campaign.summary.sent.toLocaleString('en-US')} />
                <MetricCard
                  label="Excluded"
                  value={campaign.summary.excluded.toLocaleString('en-US')}
                />
                <MetricCard
                  label="Suppressed"
                  value={campaign.summary.suppressed.toLocaleString('en-US')}
                />
                <MetricCard
                  label="Failed"
                  value={campaign.summary.failed.toLocaleString('en-US')}
                />
              </MetricGrid>
            ) : (
              <div className="space-y-4">
                <label
                  className="flex items-start gap-3 text-sm text-foreground"
                  htmlFor="pro-campaign-reviewed"
                >
                  <input
                    id="pro-campaign-reviewed"
                    type="checkbox"
                    checked={reviewed}
                    onChange={(event) => setReviewed(event.target.checked)}
                    disabled={sending}
                    className="mt-1 size-4"
                  />
                  <span>
                    I reviewed the exact recipient list and authorize this Pro-upgrade campaign
                    send. Current eligible recipients: {campaign.summary.eligible}.
                  </span>
                </label>
                <Button
                  type="button"
                  onClick={() => void sendCampaign()}
                  disabled={!reviewed || sending}
                >
                  {sending ? (
                    <LoaderCircle
                      className="animate-spin motion-reduce:animate-none"
                      aria-hidden="true"
                    />
                  ) : (
                    <Send aria-hidden="true" />
                  )}
                  {sending
                    ? 'Sending reviewed campaign…'
                    : campaign.summary.eligible === 0
                      ? 'Finalize reviewed exclusions'
                      : 'Send reviewed campaign'}
                </Button>
                {campaign.summary.eligible === 0 ? (
                  <p className="flex items-center gap-2 text-sm text-muted-foreground">
                    <MailCheck aria-hidden="true" className="size-4" />
                    No recipients remain eligible. Finalizing after review records the exclusions
                    and performs no external send.
                  </p>
                ) : null}
              </div>
            )}
          </Panel>
        </>
      ) : null}
    </div>
  );
}
