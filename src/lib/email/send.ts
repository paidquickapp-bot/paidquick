// @polsia:user-owned — PaidQuick replaced the framework email transport; keep framework upgrades from overwriting it.
// PaidQuick email transport — sends through Resend (RESEND_API_KEY, EMAIL_FROM).
// Import from server route handlers only; compose content in @/lib/email/templates.

import 'server-only';
import { env } from '@/lib/env';

export interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
  text?: string;
  replyToEmailId?: string;
  /** Overrides the default Reply-To (EMAIL_REPLY_TO), e.g. the visitor on a contact message. */
  replyTo?: string;
}

export interface SendEmailResult {
  // Resend message id.
  id: string;
}

/** Legacy helper kept for compatibility; email now goes straight to Resend. */
export function proxyBaseUrl(): string {
  return 'https://api.resend.com';
}

function fromAddress(): string {
  return process.env.EMAIL_FROM?.trim() || 'PaidQuick <hello@paidquickapp.com>';
}

/** Sends one email through Resend (https://resend.com) using RESEND_API_KEY. */
export async function sendEmail(
  input: SendEmailInput,
  options?: { signal?: AbortSignal },
): Promise<SendEmailResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) throw new Error('email send failed: RESEND_API_KEY is not set');
  const text =
    input.text ??
    input.html
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  const replyTo =
    input.replyTo?.trim() || process.env.EMAIL_REPLY_TO?.trim() || env.POLSIA_COMPANY_EMAIL?.trim();
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    signal: options?.signal
      ? AbortSignal.any([options.signal, AbortSignal.timeout(30_000)])
      : AbortSignal.timeout(30_000),
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      from: fromAddress(),
      to: [input.to],
      subject: input.subject,
      html: input.html,
      text,
      ...(replyTo ? { reply_to: replyTo } : {}),
    }),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`email send failed: ${res.status} ${detail}`.trim());
  }
  const json = (await res.json().catch(() => ({}))) as { id?: string };
  return { id: json.id ?? '' };
}
