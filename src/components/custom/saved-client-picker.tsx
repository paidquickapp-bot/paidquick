// @polsia:user-owned — select the current saved email for a document recipient.
'use client';

import { useEffect, useState } from 'react';
import { useUiCopy } from '@/components/custom/ui-language';
import { apiFetch } from '@/lib/api-client';
import { type SavedClientItem, savedClientListSchema } from '@/lib/contracts/saved-client';

function normalized(value: string): string {
  return value.trim().toLocaleLowerCase('en-US');
}

export function SavedClientPicker({
  id,
  clientName,
  selectedClientId,
  onSelect,
  enabled = true,
}: {
  id: string;
  clientName: string;
  selectedClientId: string;
  onSelect: (client: SavedClientItem | null) => void;
  enabled?: boolean;
}) {
  const copy = useUiCopy().savedClient;
  const [clients, setClients] = useState<SavedClientItem[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    setLoaded(false);
    void apiFetch('/api/clients', { schema: savedClientListSchema })
      .then((result) => {
        if (active) setClients(result.items);
      })
      .catch(() => {
        if (active) setClients([]);
      })
      .finally(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [enabled]);

  useEffect(() => {
    if (!loaded || selectedClientId || !clientName.trim()) return;
    const key = normalized(clientName);
    const matches = clients.filter(
      (client) =>
        client.email?.trim() &&
        (normalized(client.name) === key ||
          (client.company !== null && normalized(client.company) === key)),
    );
    if (matches.length === 1) onSelect(matches[0] ?? null);
  }, [clientName, clients, loaded, onSelect, selectedClientId]);

  return (
    <div className="grid gap-2">
      <label htmlFor={id} className="text-sm font-medium">
        {copy.label}
      </label>
      <select
        id={id}
        value={selectedClientId}
        onChange={(event) => {
          const selected = clients.find((client) => client.id === event.target.value) ?? null;
          onSelect(selected);
        }}
        className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
        disabled={!loaded}
      >
        <option value="">{copy.manual}</option>
        {clients.map((client) => (
          <option key={client.id} value={client.id} disabled={!client.email?.trim()}>
            {client.company ? `${client.name} · ${client.company}` : client.name}
            {client.email ? ` · ${client.email}` : ` · ${copy.addEmailFirst}`}
          </option>
        ))}
      </select>
      <p className="text-xs text-muted-foreground">{copy.help}</p>
    </div>
  );
}
