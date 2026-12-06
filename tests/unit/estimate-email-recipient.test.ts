// @polsia:user-owned — estimate email uses the current saved client address.
// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  findEstimate: vi.fn(),
  updateEstimate: vi.fn(),
  findSavedClients: vi.fn(),
  sendEmail: vi.fn(),
  estimateEmail: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/business/pro-trial-usage', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/business/pro-trial-usage')>()),
  // No trial in these scenarios: sending is never limited by the Pro trial.
  reserveTrialUsage: vi.fn(async (_userId: string, kind: 'send' | 'reminder') => ({
    trialId: null,
    kind,
    reserved: false,
  })),
  releaseTrialUsage: vi.fn(async () => undefined),
}));
vi.mock('@/lib/db', () => ({
  prisma: {
    estimate: { findFirst: mocks.findEstimate, update: mocks.updateEstimate },
    savedClient: { findFirst: vi.fn(), findMany: mocks.findSavedClients },
  },
}));
vi.mock('@/lib/business/canonical-url', () => ({
  CANONICAL_ORIGIN: 'https://paidquick.test',
  canonicalUrl: (path: string) => `https://paidquick.test${path}`,
}));
vi.mock('@/lib/email/delivery', () => ({ sendAcceptedEmail: mocks.sendEmail }));
vi.mock('@/lib/email/templates', () => ({ estimateEmail: mocks.estimateEmail }));

import { sendEstimate } from '@/lib/business/estimate-delivery';

const estimate = {
  id: 'estimate-1',
  userId: 'owner-1',
  status: 'draft',
  estimateNumber: 'EST-TEST-1',
  senderName: 'PaidQuick',
  clientName: 'QA Test Client',
  clientEmail: 'older-snapshot@example.test',
  savedClientId: null,
  token: 'estimate-token',
  documentSpec: { title: 'Estimate', totalCents: 12500 },
  depositCents: null,
  sentAt: null,
};

describe('estimate email recipient', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.findEstimate.mockResolvedValue(estimate);
    mocks.findSavedClients.mockResolvedValue([
      {
        id: 'saved-client-1',
        name: 'QA Test Client',
        company: null,
        email: 'william@investwisepartners.com',
      },
    ]);
    mocks.updateEstimate.mockImplementation(async (input: { data: Record<string, unknown> }) => ({
      ...estimate,
      ...input.data,
    }));
    mocks.sendEmail.mockResolvedValue({ id: 'accepted-1' });
    mocks.estimateEmail.mockReturnValue({
      subject: 'Estimate',
      html: '<p>Estimate</p>',
      text: 'Estimate',
    });
  });

  it('updates an older snapshot and sends the approval link to the current saved email', async () => {
    const result = await sendEstimate({
      id: estimate.id,
      userId: estimate.userId,
      confirmedRecipient: 'william@investwisepartners.com',
    });

    expect(result.kind).toBe('sent');
    expect(mocks.updateEstimate).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        data: { clientEmail: 'william@investwisepartners.com', savedClientId: 'saved-client-1' },
      }),
    );
    expect(mocks.sendEmail).toHaveBeenCalledWith(
      expect.objectContaining({ to: 'william@investwisepartners.com' }),
    );
  });
});
