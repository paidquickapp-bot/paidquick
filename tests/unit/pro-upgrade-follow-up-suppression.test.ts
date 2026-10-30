// @polsia:user-owned — scheduled promotional follow-ups stay disabled until owner authorization.
// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  findMany: vi.fn(),
  updateMany: vi.fn(),
  update: vi.fn(),
  sendEmail: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/db', () => ({
  prisma: {
    guestInvoiceFollowUp: {
      findMany: mocks.findMany,
      updateMany: mocks.updateMany,
      update: mocks.update,
    },
  },
}));
vi.mock('@/lib/email/send', () => ({ sendEmail: mocks.sendEmail }));

import { sendDueGuestInvoiceFollowUps } from '@/lib/business/guest-invoice-follow-up';

describe('scheduled invoice follow-up runner', () => {
  beforeEach(() => {
    mocks.findMany.mockReset();
    mocks.updateMany.mockReset();
    mocks.update.mockReset();
    mocks.sendEmail.mockReset();
    mocks.findMany.mockResolvedValue([
      { id: 'follow-up-1', guestInvoiceSessionId: 'session-1', step: 1 },
    ]);
    mocks.updateMany.mockResolvedValue({ count: 1 });
    mocks.update.mockResolvedValue(undefined);
  });

  it('suppresses scheduled candidates without calling the email transport', async () => {
    const result = await sendDueGuestInvoiceFollowUps(new Date('2026-10-19T00:00:00.000Z'));

    expect(result).toMatchObject({ candidates: 1, sent: 0, skipped: 1, failed: 0 });
    expect(mocks.sendEmail).not.toHaveBeenCalled();
    expect(mocks.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'follow-up-1' },
        data: expect.objectContaining({ status: 'suppressed' }),
      }),
    );
  });
});
