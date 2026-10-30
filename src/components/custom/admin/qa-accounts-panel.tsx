// @polsia:user-owned — admin controls for isolated QA users and client records.
'use client';

import { FlaskConical, RefreshCw, ShieldCheck, Trash2, UserRoundCheck } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { type FormEvent, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { apiFetch } from '@/lib/api-client';
import { useSession } from '@/lib/auth-client';
import {
  type QaAccount,
  qaAccountCleanupResponseSchema,
  qaAccountCreateResponseSchema,
  qaAccountCreateSchema,
  qaAccountListSchema,
} from '@/lib/contracts/qa-accounts';

type AccountKind = 'free_user' | 'pro_business' | 'client';

function kindLabel(kind: AccountKind) {
  if (kind === 'pro_business') return 'QA Pro business';
  if (kind === 'free_user') return 'QA free user';
  return 'QA client';
}

export function QaAccountsPanel() {
  const router = useRouter();
  const { refetch } = useSession();
  const [accounts, setAccounts] = useState<QaAccount[] | null>(null);
  const [kind, setKind] = useState<AccountKind>('free_user');
  const [name, setName] = useState('Sample account');
  const [company, setCompany] = useState('QA sample business');
  const [ownerUserId, setOwnerUserId] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [isCleaning, setIsCleaning] = useState(false);
  const [openingId, setOpeningId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState(false);

  const proBusinesses = useMemo(
    () => accounts?.filter((account) => account.kind === 'pro_business') ?? [],
    [accounts],
  );

  useEffect(() => {
    let active = true;
    apiFetch('/api/admin/qa-accounts', { schema: qaAccountListSchema })
      .then(({ accounts: rows }) => {
        if (active) setAccounts(rows);
      })
      .catch(() => {
        if (active) setLoadError(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (proBusinesses.length === 0) {
      setOwnerUserId('');
      return;
    }
    if (!proBusinesses.some((account) => account.userId === ownerUserId)) {
      setOwnerUserId(proBusinesses[0]?.userId ?? '');
    }
  }, [ownerUserId, proBusinesses]);

  async function createAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = kind === 'client' ? { kind, name, ownerUserId, company } : { kind, name };
    const parsed = qaAccountCreateSchema.safeParse(input);
    if (!parsed.success) {
      toast.error('Check the account name and try again.');
      return;
    }

    setIsCreating(true);
    try {
      const result = await apiFetch('/api/admin/qa-accounts', {
        method: 'POST',
        body: JSON.stringify(parsed.data),
        schema: qaAccountCreateResponseSchema,
      });
      setAccounts((current) => [result.account, ...(current ?? [])]);
      setName('Sample account');
      toast.success(`${kindLabel(kind)} created.`);
    } catch {
      toast.error('Could not create this QA account.');
    } finally {
      setIsCreating(false);
    }
  }

  async function openAs(account: Extract<QaAccount, { userId: string }>) {
    setOpeningId(account.id);
    try {
      await apiFetch('/api/admin/qa-accounts/impersonate', {
        method: 'POST',
        body: JSON.stringify({ userId: account.userId }),
      });
      await refetch();
      router.replace('/dashboard');
      router.refresh();
    } catch {
      toast.error('Could not open this QA account.');
      setOpeningId(null);
    }
  }

  async function cleanUp() {
    if (!window.confirm('Permanently delete every QA-labelled account and its app data?')) return;
    setIsCleaning(true);
    try {
      const result = await apiFetch('/api/admin/qa-accounts', {
        method: 'DELETE',
        schema: qaAccountCleanupResponseSchema,
      });
      setAccounts([]);
      toast.success(
        `Removed ${result.deletedUsers} QA users and ${result.deletedClients} QA clients.`,
      );
    } catch {
      toast.error('QA cleanup did not finish. QA labels remain available for a safe retry.');
    } finally {
      setIsCleaning(false);
    }
  }

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="flex items-center gap-2 text-sm font-semibold text-primary">
            <FlaskConical aria-hidden="true" className="size-4" />
            Admin tools
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-normal text-foreground">
            QA accounts
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Create isolated QA users and client records. Every entry is labelled QA and can be
            removed from this page.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          className="border-destructive/60 text-destructive hover:bg-destructive/10"
          onClick={cleanUp}
          disabled={isCleaning || !accounts || accounts.length === 0}
        >
          <Trash2 aria-hidden="true" />
          {isCleaning ? 'Cleaning…' : 'Clean up QA data'}
        </Button>
      </header>

      <section className="grid min-w-0 gap-4 rounded-xl border border-border bg-card p-5 sm:p-6">
        <div>
          <h2 className="font-semibold text-card-foreground">Create a QA account</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Account creation sends no email. Later messages to QA accounts are saved in QA email
            history without provider handoff. Open QA users with the QA session action.
          </p>
        </div>

        <form onSubmit={createAccount} className="grid min-w-0 gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <label htmlFor="qa-kind" className="text-sm font-medium">
              Account type
            </label>
            <select
              id="qa-kind"
              value={kind}
              onChange={(event) => setKind(event.target.value as AccountKind)}
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              <option value="free_user">QA free user</option>
              <option value="pro_business">QA Pro business</option>
              <option value="client">QA client under a Pro business</option>
            </select>
          </div>

          <div className="grid gap-2">
            <label htmlFor="qa-name" className="text-sm font-medium">
              {kind === 'client' ? 'Client name' : 'Account name'}
            </label>
            <Input
              id="qa-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={80}
              required
            />
          </div>

          {kind === 'client' ? (
            <>
              <div className="grid gap-2">
                <label htmlFor="qa-owner" className="text-sm font-medium">
                  QA Pro business
                </label>
                <select
                  id="qa-owner"
                  value={ownerUserId}
                  onChange={(event) => setOwnerUserId(event.target.value)}
                  disabled={proBusinesses.length === 0}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:opacity-50"
                >
                  {proBusinesses.map((account) => (
                    <option key={account.id} value={account.userId}>
                      {account.name}
                    </option>
                  ))}
                </select>
                {proBusinesses.length === 0 ? (
                  <p className="text-xs text-muted-foreground">Create a QA Pro business first.</p>
                ) : null}
              </div>
              <div className="grid gap-2">
                <label htmlFor="qa-company" className="text-sm font-medium">
                  Sample company
                </label>
                <Input
                  id="qa-company"
                  value={company}
                  onChange={(event) => setCompany(event.target.value)}
                  maxLength={100}
                />
              </div>
            </>
          ) : null}

          <div className="sm:col-span-2">
            <Button type="submit" disabled={isCreating || (kind === 'client' && !ownerUserId)}>
              {isCreating ? 'Creating…' : `Create ${kindLabel(kind)}`}
            </Button>
          </div>
        </form>
      </section>

      <section className="grid min-w-0 gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-foreground">QA-labelled accounts</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              These records are separate from customer accounts. Only QA user accounts can be
              opened.
            </p>
          </div>
          {accounts ? (
            <span className="text-sm text-muted-foreground">{accounts.length} total</span>
          ) : null}
        </div>

        {loadError ? (
          <div
            role="alert"
            className="rounded-xl border border-destructive/40 bg-card p-5 text-sm text-destructive"
          >
            Could not load QA accounts. Refresh this page to retry.
          </div>
        ) : null}
        {accounts === null && !loadError ? (
          <div className="flex min-h-32 items-center justify-center rounded-xl border border-border bg-card text-sm text-muted-foreground">
            <RefreshCw aria-hidden="true" className="mr-2 size-4 animate-spin" />
            Loading QA accounts…
          </div>
        ) : null}
        {accounts?.length === 0 && !loadError ? (
          <div className="grid min-h-36 place-items-center rounded-xl border border-dashed border-border bg-card px-5 text-center">
            <div>
              <ShieldCheck aria-hidden="true" className="mx-auto size-6 text-muted-foreground" />
              <p className="mt-2 font-medium text-foreground">No QA accounts yet</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Create a sample account above to begin.
              </p>
            </div>
          </div>
        ) : null}

        {accounts && accounts.length > 0 ? (
          <ul className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3">
            {accounts.map((account) => (
              <li
                key={account.id}
                className="flex min-w-0 flex-col gap-4 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-xs font-semibold text-amber-800 dark:text-amber-200">
                      {kindLabel(account.kind)}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      Added {new Date(account.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="mt-2 truncate font-semibold text-foreground">{account.name}</p>
                  {account.kind === 'client' ? (
                    <p className="mt-1 truncate text-sm text-muted-foreground">
                      {account.email ?? 'No email'}
                      {account.company ? ` · ${account.company}` : ''} · owned by{' '}
                      {account.ownerName}
                    </p>
                  ) : (
                    <p className="mt-1 truncate text-sm text-muted-foreground">{account.email}</p>
                  )}
                </div>
                {account.kind !== 'client' ? (
                  <Button
                    type="button"
                    variant="outline"
                    className="shrink-0"
                    onClick={() => void openAs(account)}
                    disabled={openingId !== null}
                  >
                    <UserRoundCheck aria-hidden="true" />
                    {openingId === account.id ? 'Opening…' : 'Open as this QA user'}
                  </Button>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}
      </section>
    </div>
  );
}
