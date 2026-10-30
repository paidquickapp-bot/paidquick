// @polsia:user-owned — private saved-client management island.

'use client';

import {
  Building2,
  LoaderCircle,
  Mail,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { DashboardCard } from '@/components/custom/dashboard/dashboard-card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { apiFetch } from '@/lib/api-client';
import type { DocumentLanguage } from '@/lib/contracts/document-language';
import {
  type SavedClientCreate,
  type SavedClientItem,
  savedClientCreateSchema,
  savedClientDeleteResponseSchema,
  savedClientErrorResponseSchema,
  savedClientListSchema,
  savedClientMutationResponseSchema,
} from '@/lib/contracts/saved-client';

type FormValues = {
  name: string;
  company: string;
  email: string;
  phone: string;
  language: DocumentLanguage;
};

type FormErrors = Partial<Record<keyof FormValues | 'form', string>>;

function formValues(client?: SavedClientItem | null): FormValues {
  return {
    name: client?.name ?? '',
    company: client?.company ?? '',
    email: client?.email ?? '',
    phone: client?.phone ?? '',
    language: client?.language ?? 'en',
  };
}

function apiErrors(error: unknown): FormErrors {
  if (!(error instanceof Error)) return {};
  const parsed = savedClientErrorResponseSchema.safeParse(error.cause);
  return parsed.success ? parsed.data.errors : {};
}

function ClientForm({
  initialValues,
  editing,
  pending,
  errors,
  onCancel,
  onSubmit,
}: {
  initialValues: FormValues;
  editing: boolean;
  pending: boolean;
  errors: FormErrors;
  onCancel: () => void;
  onSubmit: (values: SavedClientCreate) => Promise<void>;
}) {
  const [values, setValues] = useState(initialValues);
  const [localErrors, setLocalErrors] = useState<FormErrors>({});
  const visibleErrors = { ...localErrors, ...errors };

  const updateField = (field: keyof FormValues, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setLocalErrors((current) => ({ ...current, [field]: undefined, form: undefined }));
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsed = savedClientCreateSchema.safeParse(values);
    if (!parsed.success) {
      const nextErrors: FormErrors = {};
      for (const issue of parsed.error.issues) {
        const field = (issue.path[0] as keyof FormValues | undefined) ?? 'form';
        if (!nextErrors[field]) nextErrors[field] = issue.message;
      }
      setLocalErrors(nextErrors);
      return;
    }
    await onSubmit(parsed.data);
  };

  const field = (name: keyof FormValues, label: string, props?: { type?: string }) => {
    const id = `saved-client-${name}`;
    return (
      <div className="grid gap-2">
        <Label htmlFor={id}>{label}</Label>
        <Input
          id={id}
          type={props?.type ?? 'text'}
          value={values[name]}
          onChange={(event) => updateField(name, event.target.value)}
          aria-invalid={Boolean(visibleErrors[name])}
          aria-describedby={visibleErrors[name] ? `${id}-error` : undefined}
          disabled={pending}
        />
        {visibleErrors[name] ? (
          <p id={`${id}-error`} className="text-sm text-destructive">
            {visibleErrors[name]}
          </p>
        ) : null}
      </div>
    );
  };

  return (
    <form onSubmit={(event) => void submit(event)} className="grid gap-4">
      {visibleErrors.form ? (
        <p className="text-sm text-destructive" role="alert">
          {visibleErrors.form}
        </p>
      ) : null}
      {field('name', 'Name')}
      {field('company', 'Company')}
      {field('email', 'Email', { type: 'email' })}
      {field('phone', 'Phone', { type: 'tel' })}
      <div className="grid gap-2">
        <Label htmlFor="saved-client-language">Language</Label>
        <select
          id="saved-client-language"
          value={values.language}
          onChange={(event) => updateField('language', event.target.value as DocumentLanguage)}
          className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
          disabled={pending}
        >
          <option value="en">English</option>
          <option value="es">Spanish</option>
        </select>
      </div>
      <DialogFooter className="gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? <LoaderCircle className="animate-spin motion-reduce:animate-none" /> : null}
          {editing ? 'Save changes' : 'Add client'}
        </Button>
      </DialogFooter>
    </form>
  );
}

function ClientDetails({ client }: { client: SavedClientItem }) {
  return (
    <div className="mt-3 grid gap-2 text-sm text-muted-foreground sm:grid-cols-3">
      {client.company ? (
        <span className="flex min-w-0 items-center gap-2">
          <Building2 className="size-4 shrink-0" aria-hidden="true" />
          <span className="truncate">{client.company}</span>
        </span>
      ) : null}
      {client.email ? (
        <span className="flex min-w-0 items-center gap-2">
          <Mail className="size-4 shrink-0" aria-hidden="true" />
          <span className="truncate">{client.email}</span>
        </span>
      ) : null}
      {client.phone ? (
        <span className="flex min-w-0 items-center gap-2">
          <Phone className="size-4 shrink-0" aria-hidden="true" />
          <span className="truncate">{client.phone}</span>
        </span>
      ) : null}
      <span>Language: {client.language === 'es' ? 'Spanish' : 'English'}</span>
    </div>
  );
}

export function SavedClients() {
  const [clients, setClients] = useState<SavedClientItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<SavedClientItem | null>(null);
  const [formVersion, setFormVersion] = useState(0);
  const [formErrors, setFormErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<SavedClientItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadClients = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const result = await apiFetch('/api/clients', { schema: savedClientListSchema });
      setClients(result.items);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadClients();
  }, [loadClients]);

  const openCreate = () => {
    setEditingClient(null);
    setFormVersion((current) => current + 1);
    setFormErrors({});
    setDialogOpen(true);
  };

  const openEdit = (client: SavedClientItem) => {
    setEditingClient(client);
    setFormVersion((current) => current + 1);
    setFormErrors({});
    setDialogOpen(true);
  };

  const saveClient = async (values: SavedClientCreate) => {
    setSaving(true);
    setFormErrors({});
    try {
      const result = editingClient
        ? await apiFetch(`/api/clients/${encodeURIComponent(editingClient.id)}`, {
            method: 'PATCH',
            body: JSON.stringify(values),
            schema: savedClientMutationResponseSchema,
          })
        : await apiFetch('/api/clients', {
            method: 'POST',
            body: JSON.stringify(values),
            schema: savedClientMutationResponseSchema,
          });
      setClients((current) =>
        editingClient
          ? current.map((client) => (client.id === result.item.id ? result.item : client))
          : [result.item, ...current],
      );
      setDialogOpen(false);
      setFormErrors({});
      toast.success(editingClient ? 'Client updated' : 'Client added');
    } catch (error) {
      const errors = apiErrors(error);
      if (Object.keys(errors).length > 0) {
        setFormErrors(errors);
      } else {
        toast.error(editingClient ? 'Could not update this client.' : 'Could not add this client.');
      }
    } finally {
      setSaving(false);
    }
  };

  const deleteClient = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiFetch(`/api/clients/${encodeURIComponent(deleteTarget.id)}`, {
        method: 'DELETE',
        schema: savedClientDeleteResponseSchema,
      });
      setClients((current) => current.filter((client) => client.id !== deleteTarget.id));
      setDeleteTarget(null);
      toast.success('Client deleted');
    } catch {
      toast.error('Could not delete this client. Try again.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <section aria-labelledby="saved-clients-heading" className="grid gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">Private workspace</p>
          <h2 id="saved-clients-heading" className="mt-1 text-2xl font-semibold tracking-tight">
            Saved clients
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
            Keep your frequently used client details ready for your next piece of work.
          </p>
        </div>
        <Button type="button" onClick={openCreate}>
          <Plus aria-hidden="true" />
          Add client
        </Button>
      </div>

      {loading ? (
        <DashboardCard title="Your client list" description="Loading your private saved clients…">
          <div
            className="flex min-h-28 items-center justify-center text-sm text-muted-foreground"
            aria-live="polite"
          >
            <LoaderCircle
              className="mr-2 size-4 animate-spin motion-reduce:animate-none"
              aria-hidden="true"
            />
            Loading saved clients…
          </div>
        </DashboardCard>
      ) : loadError ? (
        <Alert variant="destructive">
          <AlertTitle>We could not load your saved clients</AlertTitle>
          <AlertDescription className="mt-2 flex flex-col items-start gap-3">
            Try the request again. Your saved data has not been changed.
            <Button type="button" variant="outline" onClick={() => void loadClients()}>
              <RefreshCw aria-hidden="true" />
              Try again
            </Button>
          </AlertDescription>
        </Alert>
      ) : clients.length === 0 ? (
        <Card className="border-dashed border-primary/30 bg-card">
          <CardContent className="flex flex-col items-start gap-4 p-6 sm:p-8">
            <div className="grid gap-2">
              <h3 className="text-lg font-semibold">No saved clients yet</h3>
              <p className="max-w-xl text-sm leading-6 text-muted-foreground">
                Add your first client here so their contact details are ready when you need them.
              </p>
            </div>
            <Button type="button" onClick={openCreate}>
              <Plus aria-hidden="true" />
              Add your first client
            </Button>
          </CardContent>
        </Card>
      ) : (
        <DashboardCard
          title="Your client list"
          description={`${clients.length} saved ${clients.length === 1 ? 'client' : 'clients'}, most recently updated first.`}
        >
          <ul className="grid gap-3" aria-label="Saved clients">
            {clients.map((client) => (
              <li key={client.id}>
                <Card className="border-border/70 shadow-none">
                  <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <h3 className="break-words font-semibold text-foreground">{client.name}</h3>
                      <ClientDetails client={client} />
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => openEdit(client)}
                        disabled={deleting}
                      >
                        <Pencil aria-hidden="true" />
                        Edit
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setDeleteTarget(client)}
                        disabled={deleting}
                        aria-label={`Delete ${client.name}`}
                      >
                        <Trash2 aria-hidden="true" />
                        Delete
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        </DashboardCard>
      )}

      <Dialog open={dialogOpen} onOpenChange={(open) => !saving && setDialogOpen(open)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingClient ? 'Edit saved client' : 'Add a saved client'}</DialogTitle>
            <DialogDescription>
              Store the details you want available in your private Pro workspace.
            </DialogDescription>
          </DialogHeader>
          <ClientForm
            key={`${editingClient?.id ?? 'new'}-${formVersion}`}
            initialValues={formValues(editingClient)}
            editing={Boolean(editingClient)}
            pending={saving}
            errors={formErrors}
            onCancel={() => setDialogOpen(false)}
            onSubmit={saveClient}
          />
        </DialogContent>
      </Dialog>

      <Dialog
        open={deleteTarget !== null}
        onOpenChange={(open) => !deleting && !open && setDeleteTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete this saved client?</DialogTitle>
            <DialogDescription>
              {deleteTarget
                ? `This will remove ${deleteTarget.name} from your private client list.`
                : 'This will remove the selected client from your private client list.'}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              disabled={deleting}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => void deleteClient()}
              disabled={deleting}
            >
              {deleting ? (
                <LoaderCircle className="animate-spin motion-reduce:animate-none" />
              ) : (
                <Trash2 aria-hidden="true" />
              )}
              Delete client
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
