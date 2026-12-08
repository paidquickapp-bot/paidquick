// @vitest-environment node
// Website contact form: saved, emailed to CONTACT_NOTIFY_EMAIL with Reply-To = visitor,
// and listed only for admins in Admin > Contact messages.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  create: vi.fn(),
  findMany: vi.fn(),
  sendLoggedEmail: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('next/headers', () => ({ headers: vi.fn(async () => new Headers()) }));
vi.mock('@/lib/auth', () => ({ auth: { api: { getSession: mocks.getSession } } }));
vi.mock('@/lib/db', () => ({
  prisma: { contactMessage: { create: mocks.create, findMany: mocks.findMany } },
}));
vi.mock('@/lib/email/delivery', () => ({ sendLoggedEmail: mocks.sendLoggedEmail }));
vi.mock('@/lib/env', () => ({ env: { BETTER_AUTH_URL: 'https://www.paidquickapp.com' } }));

import { GET as listMessages } from '@/app/api/admin/contact-messages/route';
import { POST as postContact } from '@/app/api/contact/route';

function contactRequest(body: Record<string, unknown>): Request {
  return new Request('https://paidquick.test/api/contact', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

const visitor = { name: 'QA Visitor', email: 'qa-visitor@example.test', message: 'Hello there' };

describe('POST /api/contact', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.create.mockResolvedValue({ id: 'msg_1' });
    mocks.sendLoggedEmail.mockResolvedValue({ id: 'email_1', status: 'sent' });
    vi.stubEnv('CONTACT_NOTIFY_EMAIL', 'owner@example.test');
  });
  afterEach(() => vi.unstubAllEnvs());

  it('saves the message and emails the owner with Reply-To set to the visitor', async () => {
    const response = await postContact(contactRequest(visitor));
    expect(response.status).toBe(201);
    expect(mocks.create).toHaveBeenCalledWith({ data: visitor });
    expect(mocks.sendLoggedEmail).toHaveBeenCalledTimes(1);
    const sent = mocks.sendLoggedEmail.mock.calls[0]?.[0];
    expect(sent.to).toBe('owner@example.test');
    expect(sent.replyTo).toBe('qa-visitor@example.test');
    expect(sent.subject).toBe('PaidQuick contact form: QA Visitor');
    expect(sent.html).toContain('https://www.paidquickapp.com/admin/contact-messages');
  });

  it('emails every inbox listed in CONTACT_NOTIFY_EMAIL, once each', async () => {
    vi.stubEnv(
      'CONTACT_NOTIFY_EMAIL',
      'support@example.test, owner@example.test; SUPPORT@example.test, not-an-address',
    );
    const response = await postContact(contactRequest(visitor));
    expect(response.status).toBe(201);
    const recipients = mocks.sendLoggedEmail.mock.calls.map((call) => call[0].to);
    expect(recipients).toEqual(['support@example.test', 'owner@example.test']);
  });

  it('keeps sending to the other inboxes when one send fails', async () => {
    vi.stubEnv('CONTACT_NOTIFY_EMAIL', 'first@example.test,second@example.test');
    mocks.sendLoggedEmail
      .mockRejectedValueOnce(new Error('bad address'))
      .mockResolvedValueOnce({ id: 'email_2', status: 'sent' });
    const response = await postContact(contactRequest(visitor));
    expect(response.status).toBe(201);
    expect(mocks.sendLoggedEmail).toHaveBeenCalledTimes(2);
    expect(mocks.sendLoggedEmail.mock.calls[1]?.[0].to).toBe('second@example.test');
  });

  it('still succeeds for the visitor when the email fails', async () => {
    mocks.sendLoggedEmail.mockRejectedValue(new Error('resend down'));
    const response = await postContact(contactRequest(visitor));
    expect(response.status).toBe(201);
  });

  it('sends nothing when no contact inbox is configured', async () => {
    vi.stubEnv('CONTACT_NOTIFY_EMAIL', '');
    vi.stubEnv('EMAIL_REPLY_TO', '');
    const response = await postContact(contactRequest(visitor));
    expect(response.status).toBe(201);
    expect(mocks.sendLoggedEmail).not.toHaveBeenCalled();
  });

  it('rejects the honeypot without saving', async () => {
    const response = await postContact(contactRequest({ ...visitor, website: 'spam.example' }));
    expect(response.status).toBe(400);
    expect(mocks.create).not.toHaveBeenCalled();
  });
});

describe('GET /api/admin/contact-messages', () => {
  beforeEach(() => vi.clearAllMocks());

  const request = () => new Request('https://paidquick.test/api/admin/contact-messages');

  it('requires a session', async () => {
    mocks.getSession.mockResolvedValue(null);
    expect((await listMessages(request())).status).toBe(401);
    expect(mocks.findMany).not.toHaveBeenCalled();
  });

  it('forbids non-admins', async () => {
    mocks.getSession.mockResolvedValue({ user: { role: 'user' } });
    expect((await listMessages(request())).status).toBe(403);
    expect(mocks.findMany).not.toHaveBeenCalled();
  });

  it('lists messages newest first for admins', async () => {
    mocks.getSession.mockResolvedValue({ user: { role: 'admin' } });
    mocks.findMany.mockResolvedValue([
      { id: 'b', ...visitor, createdAt: new Date('2026-11-10T15:00:00.000Z') },
    ]);
    const response = await listMessages(request());
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.items[0]).toMatchObject({ id: 'b', email: visitor.email });
    expect(body.nextCursor).toBeNull();
    expect(mocks.findMany.mock.calls[0]?.[0].orderBy[0]).toEqual({ createdAt: 'desc' });
  });
});
