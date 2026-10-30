// @polsia:user-owned — transactional email acceptance boundary.
import 'server-only';

import {
  extractEmailLinks,
  pdfLinksFromEmailLinks,
  type QaRecipientLabel,
  resolveQaRecipient,
} from '@/lib/business/qa-email';
import { prisma } from '@/lib/db';
import { type SendEmailInput, type SendEmailResult, sendEmail } from '@/lib/email/send';

export interface QaEmailCapture {
  recipient: string;
  subject: string;
  sentAt: Date;
  htmlBody: string;
  textBody: string;
  qaAccountKind: QaRecipientLabel['kind'];
  qaAccountId: string;
  links: ReturnType<typeof extractEmailLinks>;
  pdfLinks: ReturnType<typeof pdfLinksFromEmailLinks>;
}

export interface EmailDeliveryDependencies {
  resolveQaRecipient: typeof resolveQaRecipient;
  capture: (entry: QaEmailCapture) => Promise<void>;
  handoff: typeof sendEmail;
}

export interface QaCapturedEmailResult {
  id: '';
  status: 'captured';
  qaAccountKind: QaRecipientLabel['kind'];
  qaAccountId: string;
}

export type EmailDeliveryResult = SendEmailResult | QaCapturedEmailResult;

const defaultDependencies: EmailDeliveryDependencies = {
  resolveQaRecipient,
  capture: async (entry) => {
    await prisma.qaEmailLog.create({
      data: {
        recipient: entry.recipient,
        subject: entry.subject,
        sentAt: entry.sentAt,
        htmlBody: entry.htmlBody,
        textBody: entry.textBody,
        qaAccountKind: entry.qaAccountKind,
        qaAccountId: entry.qaAccountId,
        links: entry.links.map(({ label, url }) => ({ label, url })),
        pdfLinks: entry.pdfLinks.map(({ label, url }) => ({ label, url })),
      },
    });
  },
  handoff: sendEmail,
};

function providerTextBody(input: SendEmailInput): string {
  return (
    input.text ??
    input.html
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  );
}

/** Capture labelled QA mail locally; ordinary mail keeps the unchanged module handoff. */
export async function sendLoggedEmail(
  input: SendEmailInput,
  dependencies: EmailDeliveryDependencies = defaultDependencies,
): Promise<EmailDeliveryResult> {
  let qaRecipient: QaRecipientLabel | null;
  try {
    qaRecipient = await dependencies.resolveQaRecipient(input.to);
  } catch {
    // Classification is best-effort so database trouble cannot interrupt ordinary customer mail.
    return dependencies.handoff(input);
  }

  if (qaRecipient) {
    const textBody = providerTextBody(input);
    const links = extractEmailLinks(input.html, textBody);
    await dependencies.capture({
      recipient: input.to,
      subject: input.subject,
      sentAt: new Date(),
      htmlBody: input.html,
      textBody,
      qaAccountKind: qaRecipient.kind,
      qaAccountId: qaRecipient.accountId,
      links,
      pdfLinks: pdfLinksFromEmailLinks(links),
    });
    return {
      id: '',
      status: 'captured',
      qaAccountKind: qaRecipient.kind,
      qaAccountId: qaRecipient.accountId,
    };
  }

  return dependencies.handoff(input);
}

export function isEmailDeliveryAccepted(result: EmailDeliveryResult): boolean {
  return ('status' in result && result.status === 'captured') || Boolean(result.id);
}

export function emailProviderMessageId(result: EmailDeliveryResult): string | null {
  if ('status' in result && result.status === 'captured') return null;
  return result.id || null;
}

/**
 * Treat a proxy response without a stored message id as a failed delivery.
 * The framework transport intentionally exposes that state for suppressed
 * recipients; product workflows must not mark those messages as sent.
 */
export async function sendAcceptedEmail(input: SendEmailInput): Promise<EmailDeliveryResult> {
  const result = await sendLoggedEmail(input);
  if (!isEmailDeliveryAccepted(result)) {
    throw new Error('The email provider did not accept the message.');
  }
  return result;
}
