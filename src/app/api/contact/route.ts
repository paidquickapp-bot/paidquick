// @polsia:user-owned
//
// POST /api/contact — plain REST route handler that writes a ContactMessage and
// then emails it to the owner (CONTACT_NOTIFY_EMAIL) with Reply-To set to the
// visitor, so a submission is actually READ by someone and can be answered.
// Every message is also listed in Admin > Contact messages.
// Lives under /api, which proxy.ts's matcher excludes (no CSP/nonce, not proxied).
// PUBLIC — no auth check.
//
// Requires the `email` module (@/lib/email/send + templates).

import 'server-only';
import { NextResponse } from 'next/server';
import { contactSchema } from '@/lib/contact/schema';
import { prisma } from '@/lib/db';
import { sendLoggedEmail } from '@/lib/email/delivery';
import { notificationEmail } from '@/lib/email/templates';
import { env } from '@/lib/env';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const body = await req.json();
  if (typeof body.website === 'string' && body.website.trim()) {
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 400 });
  }

  const result = contactSchema.safeParse({
    name: body.name,
    email: body.email,
    message: body.message,
    website: body.website,
  });
  if (!result.success) {
    const fieldErrors = result.error.flatten().fieldErrors;
    return NextResponse.json(
      {
        errors: {
          name: fieldErrors.name?.[0],
          email: fieldErrors.email?.[0],
          message: fieldErrors.message?.[0],
        },
      },
      { status: 400 },
    );
  }

  try {
    const contact = {
      name: result.data.name,
      email: result.data.email,
      message: result.data.message,
    };
    await prisma.contactMessage.create({ data: contact });
  } catch {
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }

  await notifyOwner(result.data);

  return NextResponse.json({ ok: true }, { status: 201 });
}

/** Inbox that receives website contact messages (set in DigitalOcean app settings). */
function contactNotifyAddress(): string | undefined {
  return (
    process.env.CONTACT_NOTIFY_EMAIL?.trim() || process.env.EMAIL_REPLY_TO?.trim() || undefined
  );
}

/**
 * Email the message to the owner. The row above is already committed and is the
 * source of truth (Admin > Contact messages lists it), so this is best-effort: a
 * failing send must never turn a captured message into an error for the visitor.
 * Reply-To is the visitor, so "Reply" in the inbox answers them directly.
 */
async function notifyOwner(input: { name: string; email: string; message: string }) {
  const to = contactNotifyAddress();
  if (!to) return;
  const shortName = input.name.length > 60 ? `${input.name.slice(0, 57)}...` : input.name;

  try {
    const appUrl = new URL(env.BETTER_AUTH_URL || 'https://www.paidquickapp.com').origin;
    await sendLoggedEmail({
      to,
      replyTo: input.email,
      ...notificationEmail({
        subject: `New website message from ${shortName}`,
        title: 'New contact message',
        lines: [
          `From: ${input.name} <${input.email}>`,
          input.message,
          'Reply to this email to answer them directly.',
        ],
        cta: { label: 'Open Contact messages', url: `${appUrl}/admin/contact-messages` },
      }),
    });
  } catch {
    // Deliberately swallowed — see the best-effort note above.
  }
}
