// @polsia:user-owned — current saved-client email resolution coverage.
// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ findFirst: vi.fn(), findMany: vi.fn() }));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/db', () => ({
  prisma: { savedClient: { findFirst: mocks.findFirst, findMany: mocks.findMany } },
}));

import { resolveSavedClientRecipient } from '@/lib/business/saved-client-recipient';

describe('saved client recipient resolution', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.findFirst.mockResolvedValue(null);
    mocks.findMany.mockResolvedValue([]);
  });

  it('uses the current saved email for a unique matching client and discloses the old snapshot', async () => {
    mocks.findMany.mockResolvedValue([
      {
        id: 'saved-client-1',
        name: 'QA Test Client',
        company: null,
        email: 'william@investwisepartners.com',
      },
    ]);

    await expect(
      resolveSavedClientRecipient({
        userId: 'owner-1',
        clientName: 'QA Test Client',
        snapshotEmail: 'older-snapshot@example.test',
      }),
    ).resolves.toEqual({
      email: 'william@investwisepartners.com',
      savedClientId: 'saved-client-1',
      source: 'saved_client',
      snapshotEmail: 'older-snapshot@example.test',
    });
  });

  it('keeps an older document snapshot when the saved-client match is ambiguous', async () => {
    mocks.findMany.mockResolvedValue([
      { id: 'saved-client-1', name: 'QA Test Client', company: null, email: 'first@example.test' },
      { id: 'saved-client-2', name: 'QA Test Client', company: null, email: 'second@example.test' },
    ]);

    await expect(
      resolveSavedClientRecipient({
        userId: 'owner-1',
        clientName: 'QA Test Client',
        snapshotEmail: 'older-snapshot@example.test',
      }),
    ).resolves.toEqual({
      email: 'older-snapshot@example.test',
      savedClientId: null,
      source: 'document_snapshot',
      snapshotEmail: 'older-snapshot@example.test',
    });
  });
});
