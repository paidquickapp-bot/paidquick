// @polsia:user-owned — resolve a document's recipient from its current saved client.
import 'server-only';

import type { DocumentLanguage } from '@/lib/contracts/document-language';
import { prisma } from '@/lib/db';

export type SavedClientRecipient = {
  email: string;
  savedClientId: string | null;
  source: 'saved_client' | 'document_snapshot';
  snapshotEmail: string;
};

export class SavedClientRecipientUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SavedClientRecipientUnavailableError';
  }
}

export async function resolveSavedClientLanguage(input: {
  userId: string;
  savedClientId?: string | null;
}): Promise<DocumentLanguage> {
  if (!input.savedClientId) return 'en';
  const client = await prisma.savedClient.findFirst({
    where: { id: input.savedClientId, userId: input.userId },
    select: { language: true },
  });
  return client?.language === 'es' ? 'es' : 'en';
}

function normalized(value: string): string {
  return value.trim().toLocaleLowerCase('en-US');
}

export async function resolveSavedClientRecipient(input: {
  userId: string;
  clientName: string;
  snapshotEmail: string;
  savedClientId?: string | null;
}): Promise<SavedClientRecipient> {
  if (input.savedClientId) {
    const client = await prisma.savedClient.findFirst({
      where: { id: input.savedClientId, userId: input.userId },
      select: { id: true, email: true },
    });
    if (!client) {
      throw new SavedClientRecipientUnavailableError('The selected saved client is unavailable.');
    }
    if (!client.email?.trim()) {
      throw new SavedClientRecipientUnavailableError(
        'Add an email to this saved client before sending.',
      );
    }
    return {
      email: client.email.trim(),
      savedClientId: client.id,
      source: 'saved_client',
      snapshotEmail: input.snapshotEmail,
    };
  }

  const clientName = normalized(input.clientName);
  if (clientName) {
    const clients = await prisma.savedClient.findMany({
      where: { userId: input.userId },
      select: { id: true, name: true, company: true, email: true },
    });
    const matches = clients.filter(
      (client) =>
        normalized(client.name) === clientName ||
        (client.company !== null && normalized(client.company) === clientName),
    );
    if (matches.length === 1) {
      const client = matches[0];
      if (!client) throw new Error('Saved client match unexpectedly disappeared.');
      if (!client.email?.trim()) {
        throw new SavedClientRecipientUnavailableError(
          'Add an email to the matching saved client before sending.',
        );
      }
      return {
        email: client.email.trim(),
        savedClientId: client.id,
        source: 'saved_client',
        snapshotEmail: input.snapshotEmail,
      };
    }
  }

  return {
    email: input.snapshotEmail.trim(),
    savedClientId: null,
    source: 'document_snapshot',
    snapshotEmail: input.snapshotEmail,
  };
}
