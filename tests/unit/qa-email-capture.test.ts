// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const qaDb = vi.hoisted(() => ({
  qaUserFindMany: vi.fn(),
  savedClientFindMany: vi.fn(),
  userFindMany: vi.fn(),
  qaClientFindMany: vi.fn(),
  qaEmailCreate: vi.fn(),
  sendEmail: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/db', () => ({
  prisma: {
    qaUserAccount: { findMany: qaDb.qaUserFindMany },
    savedClient: { findMany: qaDb.savedClientFindMany },
    user: { findMany: qaDb.userFindMany },
    qaClientAccount: { findMany: qaDb.qaClientFindMany },
    qaEmailLog: { create: qaDb.qaEmailCreate },
  },
}));
vi.mock('@/lib/email/send', () => ({ sendEmail: qaDb.sendEmail }));

import {
  classifyQaRecipient,
  extractEmailLinks,
  pdfLinksFromEmailLinks,
  resolveQaRecipient,
} from '@/lib/business/qa-email';
import {
  type EmailDeliveryDependencies,
  isEmailDeliveryAccepted,
  sendAcceptedEmail,
  sendLoggedEmail,
} from '@/lib/email/delivery';

const labels = [
  { kind: 'user' as const, accountId: 'qa-user-label', email: 'qa-user@example.invalid' },
  { kind: 'client' as const, accountId: 'qa-client-label', email: 'qa-client@example.invalid' },
];

describe('QA email recipient classification', () => {
  beforeEach(() => {
    for (const mock of Object.values(qaDb)) mock.mockReset();
    qaDb.qaUserFindMany.mockResolvedValue([]);
    qaDb.savedClientFindMany.mockResolvedValue([]);
    qaDb.userFindMany.mockResolvedValue([]);
    qaDb.qaClientFindMany.mockResolvedValue([]);
  });

  it('matches an explicitly labelled QA user by linked email', () => {
    expect(classifyQaRecipient('qa-user@example.invalid', labels)).toEqual(labels[0]);
  });

  it('matches an explicitly labelled QA client by saved-client email', () => {
    expect(classifyQaRecipient('QA Client <qa-client@example.invalid>', labels)).toEqual(labels[1]);
  });

  it('does not classify an unlabelled address just because it ends in .invalid', () => {
    expect(classifyQaRecipient('unlabelled@example.invalid', labels)).toBeNull();
  });

  it('resolves the user label only when its linked auth user still has that email', async () => {
    qaDb.qaUserFindMany.mockResolvedValue([
      { id: 'qa-user-label', userId: 'user-1', email: 'qa-user@example.invalid' },
    ]);
    qaDb.userFindMany.mockResolvedValue([{ id: 'user-1', email: 'qa-user@example.invalid' }]);

    await expect(resolveQaRecipient('qa-user@example.invalid')).resolves.toEqual(labels[0]);
  });

  it('resolves a client label through its saved-client id', async () => {
    qaDb.savedClientFindMany.mockResolvedValue([
      { id: 'saved-client-1', email: 'qa-client@example.invalid' },
    ]);
    qaDb.qaClientFindMany.mockResolvedValue([
      { id: 'qa-client-label', savedClientId: 'saved-client-1' },
    ]);

    await expect(resolveQaRecipient('qa-client@example.invalid')).resolves.toEqual(labels[1]);
  });

  it('resolves no label for an unlabelled .invalid address', async () => {
    await expect(resolveQaRecipient('ordinary@example.invalid')).resolves.toBeNull();
  });
});

describe('QA email capture and provider handoff', () => {
  it('persists an explicitly labelled QA message and returns captured success without transport', async () => {
    const input = {
      to: 'qa-user@example.invalid',
      subject: 'Synthetic QA message',
      html: '<p>Full <a href="https://paidquickapp.com/sample">HTML</a> body</p>',
      text: 'Full text body with https://paidquickapp.com/sample',
    };
    qaDb.qaUserFindMany.mockResolvedValue([
      { id: 'qa-user-label', userId: 'user-1', email: input.to },
    ]);
    qaDb.userFindMany.mockResolvedValue([{ id: 'user-1', email: input.to }]);
    qaDb.qaEmailCreate.mockResolvedValue({ id: 'qa-log-1' });

    const result = await sendAcceptedEmail(input);

    expect(result).toMatchObject({
      id: '',
      status: 'captured',
      qaAccountKind: 'user',
      qaAccountId: 'qa-user-label',
    });
    expect(isEmailDeliveryAccepted(result)).toBe(true);
    expect(qaDb.qaEmailCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        recipient: input.to,
        subject: input.subject,
        htmlBody: input.html,
        textBody: input.text,
        qaAccountKind: 'user',
        qaAccountId: 'qa-user-label',
        links: [{ label: 'HTML', url: 'https://paidquickapp.com/sample' }],
      }),
    });
    expect(qaDb.sendEmail).not.toHaveBeenCalled();
  });

  it('stores full bodies and links and returns success without provider handoff', async () => {
    const events: string[] = [];
    const captures: Parameters<EmailDeliveryDependencies['capture']>[0][] = [];
    const handoff = vi.fn(async () => ({ id: 'provider-should-not-be-called' }));
    const input = {
      to: 'qa-user@example.invalid',
      subject: 'Review this message',
      html: '<p>Review the <a href="https://paidquickapp.com/invoice/qa">invoice</a>.</p>',
      text: 'Review the invoice: https://paidquickapp.com/invoice/qa',
    };
    const dependencies: EmailDeliveryDependencies = {
      resolveQaRecipient: vi.fn().mockResolvedValue(labels[0]),
      capture: vi.fn(async (entry) => {
        events.push('capture');
        captures.push(entry);
      }),
      handoff,
    };

    const result = await sendLoggedEmail(input, dependencies);

    expect(result).toEqual({
      id: '',
      status: 'captured',
      qaAccountKind: 'user',
      qaAccountId: 'qa-user-label',
    });
    expect(events).toEqual(['capture']);
    expect(captures).toHaveLength(1);
    expect(captures[0]).toMatchObject({
      recipient: input.to,
      subject: input.subject,
      htmlBody: input.html,
      textBody: input.text,
      qaAccountKind: 'user',
      links: [{ label: 'invoice', url: 'https://paidquickapp.com/invoice/qa' }],
      pdfLinks: [],
    });
    expect(captures[0]?.sentAt).toBeInstanceOf(Date);
    expect(handoff).not.toHaveBeenCalled();
  });

  it('stores QA client PDF links without handing off to the provider', async () => {
    const events: string[] = [];
    const captures: Parameters<EmailDeliveryDependencies['capture']>[0][] = [];
    const input = {
      to: 'qa-client@example.invalid',
      subject: 'Your invoice PDF',
      html: '<p><a href="https://paidquickapp.com/api/invoice/pdf?id=qa">View PDF</a></p>',
      text: 'View PDF: https://paidquickapp.com/api/invoice/pdf?id=qa',
    };
    const handoff = vi.fn(async () => ({ id: 'provider-should-not-be-called' }));
    const dependencies: EmailDeliveryDependencies = {
      resolveQaRecipient: vi.fn().mockResolvedValue(labels[1]),
      capture: vi.fn(async (entry) => {
        events.push('capture');
        captures.push(entry);
      }),
      handoff,
    };

    await sendLoggedEmail(input, dependencies);

    expect(events).toEqual(['capture']);
    expect(captures[0]?.pdfLinks).toEqual([
      { label: 'View PDF', url: 'https://paidquickapp.com/api/invoice/pdf?id=qa' },
    ]);
    expect(handoff).not.toHaveBeenCalled();
  });

  it('does not capture ordinary customer mail and hands off the original payload unchanged', async () => {
    const capture = vi.fn(async () => undefined);
    const input = {
      to: 'customer@sample.test',
      subject: 'Customer message',
      html: '<p>Customer content</p>',
      text: 'Customer content',
    };
    const providerPayloads: Parameters<EmailDeliveryDependencies['handoff']>[0][] = [];
    const forwardToProvider = vi.fn(
      async (message: Parameters<EmailDeliveryDependencies['handoff']>[0]) => {
        providerPayloads.push(message);
        return { id: 'accepted-without-message-body' };
      },
    );

    const result = await sendLoggedEmail(input, {
      resolveQaRecipient: vi.fn().mockResolvedValue(null),
      capture,
      handoff: forwardToProvider,
    });

    expect(result).toEqual({ id: 'accepted-without-message-body' });
    expect(capture).not.toHaveBeenCalled();
    expect(forwardToProvider).toHaveBeenCalledOnce();
    expect(providerPayloads[0]).toBe(input);
  });

  it('keeps ordinary provider delivery available if QA classification is unavailable', async () => {
    const input = {
      to: 'customer@sample.test',
      subject: 'Original subject',
      html: '<p>Original HTML</p>',
      text: 'Original text',
    };
    const capture = vi.fn(async () => undefined);
    const providerPayloads: Parameters<EmailDeliveryDependencies['handoff']>[0][] = [];
    const handoff = vi.fn(async (message: Parameters<EmailDeliveryDependencies['handoff']>[0]) => {
      providerPayloads.push(message);
      return { id: 'provider-message-id' };
    });

    const result = await sendLoggedEmail(input, {
      resolveQaRecipient: vi.fn().mockRejectedValue(new Error('Synthetic lookup failure')),
      capture,
      handoff,
    });

    expect(result).toEqual({ id: 'provider-message-id' });
    expect(capture).not.toHaveBeenCalled();
    expect(providerPayloads[0]).toBe(input);
  });

  it('extracts only clickable links from authored anchors and plain URLs', () => {
    const links = extractEmailLinks(
      '<a href="https://paidquickapp.com/file.pdf?download=1">Download PDF</a>',
      'More: https://paidquickapp.com/terms',
    );
    expect(links).toEqual([
      { label: 'Download PDF', url: 'https://paidquickapp.com/file.pdf?download=1' },
      { label: 'https://paidquickapp.com/terms', url: 'https://paidquickapp.com/terms' },
    ]);
    expect(pdfLinksFromEmailLinks(links)).toEqual([links[0]]);
  });
});
