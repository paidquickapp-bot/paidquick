// @polsia:user-owned — "Delete account" on /profile (self-service deletion, App Store / Google Play rule).
'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const CONFIRM_WORD = 'DELETE';

type Status =
  | { state: 'loading' }
  | { state: 'ready'; canDelete: boolean; blockerMessage: string | null }
  | { state: 'error' };

export function DeleteAccountCard() {
  const [status, setStatus] = useState<Status>({ state: 'loading' });
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState('');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setStatus({ state: 'loading' });
    fetch('/api/account/delete', { cache: 'no-store' })
      .then((response) => (response.ok ? response.json() : Promise.reject(response)))
      .then((body: { canDelete: boolean; blocker: { message: string } | null }) => {
        if (!cancelled) {
          setStatus({
            state: 'ready',
            canDelete: body.canDelete,
            blockerMessage: body.blocker?.message ?? null,
          });
        }
      })
      .catch(() => {
        if (!cancelled) setStatus({ state: 'error' });
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  async function deleteAccount() {
    setDeleting(true);
    try {
      const response = await fetch('/api/account/delete', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ confirm }),
      });
      const body = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        toast.error(body.error ?? 'We could not delete your account. Please try again.');
        setDeleting(false);
        return;
      }
      window.location.assign('/?account=deleted');
    } catch {
      toast.error('We could not delete your account. Please try again.');
      setDeleting(false);
    }
  }

  const confirmed = confirm.trim().toUpperCase() === CONFIRM_WORD;

  return (
    <Card className="mt-6 border border-destructive/30 bg-card/95">
      <CardHeader className="pb-2">
        <CardTitle className="text-h4">Delete account</CardTitle>
        <CardDescription>
          Permanently delete your PaidQuick account and everything in it: invoices, estimates,
          clients, settings, photos and attachments. This cannot be undone. Free invoices without an
          account will still work.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        {!open ? (
          <div>
            <Button type="button" variant="outline" onClick={() => setOpen(true)}>
              Delete my account
            </Button>
          </div>
        ) : status.state === 'loading' ? (
          <p className="text-sm text-muted-foreground">Checking your account…</p>
        ) : status.state === 'error' ? (
          <p className="text-sm text-destructive">
            We could not check your account right now. Please try again in a few minutes.
          </p>
        ) : !status.canDelete ? (
          <p className="text-sm text-foreground" role="alert">
            {status.blockerMessage}
          </p>
        ) : (
          <div className="grid gap-3">
            <p className="text-sm text-muted-foreground">
              Download any invoices you want to keep before you continue.
            </p>
            <div className="grid gap-2">
              <Label htmlFor="delete-account-confirm">
                Type <span className="font-semibold">{CONFIRM_WORD}</span> to confirm
              </Label>
              <Input
                id="delete-account-confirm"
                autoComplete="off"
                value={confirm}
                onChange={(event) => setConfirm(event.target.value)}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="destructive"
                disabled={!confirmed || deleting}
                onClick={() => void deleteAccount()}
              >
                {deleting ? 'Deleting…' : 'Permanently delete my account'}
              </Button>
              <Button
                type="button"
                variant="ghost"
                disabled={deleting}
                onClick={() => {
                  setOpen(false);
                  setConfirm('');
                }}
              >
                Cancel
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
