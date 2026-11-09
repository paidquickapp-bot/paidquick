// @polsia:user-owned — GET: can this account be deleted? POST: permanently delete it.
import { NextResponse } from 'next/server';
import {
  ACCOUNT_DELETION_CONFIRM_WORD,
  deleteUserAccount,
  getDeletionBlocker,
} from '@/lib/business/account-deletion';
import { sendAcceptedEmail } from '@/lib/email/delivery';
import { requireAuth, type SessionUser } from '@/lib/require-auth';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  let user: SessionUser;
  try {
    user = await requireAuth(request);
  } catch (response) {
    return response as Response;
  }
  const blocker = await getDeletionBlocker(user);
  return NextResponse.json({ canDelete: blocker === null, blocker });
}

export async function POST(request: Request) {
  let user: SessionUser;
  try {
    user = await requireAuth(request);
  } catch (response) {
    return response as Response;
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    body = null;
  }
  const confirm =
    body && typeof body === 'object' && 'confirm' in body
      ? (body as { confirm: unknown }).confirm
      : null;
  if (
    typeof confirm !== 'string' ||
    confirm.trim().toUpperCase() !== ACCOUNT_DELETION_CONFIRM_WORD
  ) {
    return NextResponse.json(
      { error: `Type ${ACCOUNT_DELETION_CONFIRM_WORD} to confirm.` },
      { status: 400 },
    );
  }

  const blocker = await getDeletionBlocker(user);
  if (blocker) return NextResponse.json({ error: blocker.message, blocker }, { status: 409 });

  try {
    await deleteUserAccount(user.id);
  } catch {
    return NextResponse.json(
      {
        error: 'We could not delete your account right now. Nothing was deleted. Please try again.',
      },
      { status: 500 },
    );
  }

  await sendAcceptedEmail({
    to: user.email,
    subject: 'Your PaidQuick account was deleted',
    text: `Hi${user.name ? ` ${user.name}` : ''},\n\nYour PaidQuick account and its invoices, estimates, clients and settings have been permanently deleted, as you asked.\n\nYou can still make free invoices at https://www.paidquickapp.com without an account.\n\nQuestions? Reply to support@paidquickapp.com.\n\nPaidQuick`,
    html: `<p>Hi${user.name ? ` ${escapeHtml(user.name)}` : ''},</p><p>Your PaidQuick account and its invoices, estimates, clients and settings have been permanently deleted, as you asked.</p><p>You can still make free invoices at <a href="https://www.paidquickapp.com">paidquickapp.com</a> without an account.</p><p>Questions? Email support@paidquickapp.com.</p><p>PaidQuick</p>`,
  }).catch(() => undefined);

  return NextResponse.json({ deleted: true });
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
}
