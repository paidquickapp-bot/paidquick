// @polsia:user-owned — your email templates. Edit, add, or delete freely.
// Each template returns { subject, html, text }; send it via the framework transport:
//   import { sendEmail } from '@/lib/email/send';
//   import { welcomeEmail } from '@/lib/email/templates';
//   await sendEmail({ to: user.email, ...welcomeEmail({ name: user.name }) });
// renderEmail() is a plain inline-styled shell — email clients drop <style>/<link>, so style inline.
// renderEmail() auto-escapes its heading/body/cta/footer, so pass RAW values (don't escapeHtml() them
// first — that double-escapes). escapeHtml() is only for when you hand-build an html string yourself.

import {
  formatCustomerDocumentDate,
  localizedInvoicePaymentTerms,
  localizedPaymentInstructionText,
  localizedPaymentMethodLabel,
} from '@/lib/business/document-language';
import {
  formatProDate,
  PRO_CANONICAL_ORIGIN,
  PRO_MONTHLY_PRICE_USD,
  PRO_YEARLY_PRICE_USD,
  PRO_YEARLY_SAVINGS_PERCENT,
} from '@/lib/business/pro';
import type { DocumentLanguage } from '@/lib/contracts/document-language';

/** Subject + rendered bodies — spread into sendEmail({ to, ... }). */
export interface EmailContent {
  subject: string;
  html: string;
  text?: string;
}

export interface RenderEmailOptions {
  heading: string;
  /** Body paragraphs (plain text; escaped for you). */
  body: string[];
  /** Optional call-to-action button. */
  cta?: { label: string; url: string };
  extraCtas?: Array<{ label: string; url: string }>;
  /** Optional footer line under the divider. */
  footer?: string;
  /** Optional links shown in the footer and repeated in plain text. */
  footerLinks?: Array<{ label: string; url: string }>;
}

/** Escape a value for safe interpolation into an HTML attribute or text node. */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Wrap content in a minimal, inline-styled email shell. Restyle to match the brand. */
export function renderEmail(options: RenderEmailOptions): { html: string; text: string } {
  const paragraphs = options.body
    .map(
      (line) =>
        `<p style="margin:0 0 16px;color:#333333;font-size:15px;line-height:1.6;">${escapeHtml(line)}</p>`,
    )
    .join('');
  const buttons = [options.cta, ...(options.extraCtas ?? [])].filter(
    (value): value is { label: string; url: string } => Boolean(value),
  );
  const button = buttons.length
    ? `<div style="margin:24px 0 0;">${buttons
        .map(
          (cta) =>
            `<p style="margin:0 0 10px;"><a href="${escapeHtml(cta.url)}" style="display:inline-block;padding:10px 20px;background:#111111;color:#ffffff;text-decoration:none;font-size:15px;">${escapeHtml(cta.label)}</a></p>`,
        )
        .join('')}</div>`
    : '';
  const footerLinks = options.footerLinks?.length
    ? `<p style="margin:8px 0 0;">${options.footerLinks
        .map(
          (link) =>
            `<a href="${escapeHtml(link.url)}" style="color:#777777;text-decoration:underline;">${escapeHtml(link.label)}</a>`,
        )
        .join(' <span aria-hidden="true">·</span> ')}</p>`
    : '';
  const hasFooterContent = Boolean(options.footer || options.footerLinks?.length);
  const footer = hasFooterContent
    ? `<div style="margin-top:24px;padding-top:16px;border-top:1px solid #e5e5e5;color:#999999;font-size:12px;">${options.footer ? escapeHtml(options.footer) : ''}${footerLinks}</div>`
    : '';
  const html = [
    '<div style="max-width:560px;margin:0 auto;padding:24px;font-family:Arial,Helvetica,sans-serif;">',
    `<h1 style="margin:0 0 16px;color:#111111;font-size:22px;">${escapeHtml(options.heading)}</h1>`,
    paragraphs,
    button,
    footer,
    '</div>',
  ].join('');
  const text = [
    options.heading,
    '',
    ...options.body,
    ...(buttons.length ? ['', ...buttons.map((cta) => `${cta.label}: ${cta.url}`)] : []),
    ...(hasFooterContent
      ? [
          '',
          ...(options.footer ? [options.footer] : []),
          ...(options.footerLinks ?? []).map((link) => `${link.label}: ${link.url}`),
        ]
      : []),
  ].join('\n');
  return { html, text };
}

// ─── Example templates — edit / add / remove to fit the app ───

/** Welcome email for a new signup. */
export function welcomeEmail(input: { name: string; ctaUrl?: string }): EmailContent {
  const { html, text } = renderEmail({
    heading: `Welcome to PaidQuick, ${input.name}!`,
    body: [
      'Your PaidQuick account is ready. Keep invoices simple and spend more time on the work that pays you.',
    ],
    cta: input.ctaUrl ? { label: 'Open PaidQuick', url: input.ctaUrl } : undefined,
    footer: 'You received this because you created a PaidQuick account.',
    footerLinks: [
      { label: 'PaidQuick home', url: 'https://www.paidquickapp.com/' },
      { label: 'Privacy', url: 'https://www.paidquickapp.com/privacy' },
      { label: 'Terms', url: 'https://www.paidquickapp.com/terms' },
    ],
  });
  return { subject: 'Welcome to PaidQuick!', html, text };
}

/** Verification email for the Better Auth signup and resend flows. */
export function verificationEmail(input: { name: string; verificationUrl: string }): EmailContent {
  const { html, text } = renderEmail({
    heading: `Verify your PaidQuick email, ${input.name}`,
    body: [
      'Please verify your email address to finish setting up your PaidQuick account.',
      'This link is personal to you and will expire for your security.',
    ],
    cta: { label: 'Verify email address', url: input.verificationUrl },
    footer: 'You received this because you created a PaidQuick account.',
    footerLinks: [
      { label: 'PaidQuick home', url: 'https://www.paidquickapp.com/' },
      { label: 'Privacy', url: 'https://www.paidquickapp.com/privacy' },
      { label: 'Terms', url: 'https://www.paidquickapp.com/terms' },
    ],
  });
  return { subject: 'Verify your PaidQuick email', html, text };
}

/** Single-use password reset email sent by Better Auth's reset flow. */
export function passwordResetEmail(input: { name: string; resetUrl: string }): EmailContent {
  const { html, text } = renderEmail({
    heading: 'Reset your PaidQuick password',
    body: [
      `Hi ${input.name},`,
      'Use the button below to choose a new password for your PaidQuick account.',
      'This link expires in one hour and can be used only once.',
    ],
    cta: { label: 'Reset your PaidQuick password', url: input.resetUrl },
    footer: 'You received this because a password reset was requested for a PaidQuick account.',
  });
  return { subject: 'Reset your PaidQuick password', html, text };
}

/** Generic notification email. */
export function notificationEmail(input: {
  subject: string;
  title: string;
  lines: string[];
  cta?: { label: string; url: string };
}): EmailContent {
  const { html, text } = renderEmail({ heading: input.title, body: input.lines, cta: input.cta });
  return { subject: input.subject, html, text };
}

const TRIAL_PRICE_LINE = `$${PRO_MONTHLY_PRICE_USD}/month, or $${PRO_YEARLY_PRICE_USD}/year paid once (save ${PRO_YEARLY_SAVINGS_PERCENT}%, no auto-renew)`;
const TRIAL_PAYMENTS_LINE =
  'PaidQuick never processes or holds payments. Clients pay you directly through your own Venmo, Cash App, PayPal, or Zelle account.';

/** Sent in the last 24 hours of a trial (7-day or 14-day referred). */
export function proTrialEndsTomorrowEmail(input: {
  endsAt: Date;
  trialDays?: number;
}): EmailContent {
  const endDate = formatProDate(input.endsAt);
  const days = input.trialDays ?? 7;
  const { html, text } = renderEmail({
    heading: 'Your PaidQuick Pro trial ends tomorrow',
    body: [
      `Your ${days}-day free trial ends ${endDate ? `on ${endDate}` : 'tomorrow'}. No card was needed to start, so nothing will be charged.`,
      `To keep tap-to-pay invoice links, estimates with deposits, automatic reminders, and recurring invoices, choose a plan: ${TRIAL_PRICE_LINE}.`,
      'If you do nothing, Pro pauses and the free invoice maker keeps working. Your account data stays saved.',
      TRIAL_PAYMENTS_LINE,
    ],
    cta: { label: 'Keep Pro', url: `${PRO_CANONICAL_ORIGIN}/upgrade` },
  });
  return { subject: 'Your PaidQuick Pro trial ends tomorrow', html, text };
}

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Countdown email for the last days of a trial ("ends in 3 days", "ends in 2 days"). The day
 * count is worked out when the email is sent, so a delayed retry never states the wrong number.
 * Nothing is deleted when a trial ends, so the email says Pro pauses and the data stays saved.
 */
export function proTrialEndsSoonEmail(input: {
  endsAt: Date;
  trialDays?: number;
  now?: Date;
}): EmailContent {
  const now = input.now ?? new Date();
  const daysLeft = Math.max(1, Math.ceil((input.endsAt.getTime() - now.getTime()) / DAY_MS));
  const when = daysLeft === 1 ? 'tomorrow' : `in ${daysLeft} days`;
  const endDate = formatProDate(input.endsAt);
  const days = input.trialDays ?? 7;
  const heading = `Your PaidQuick Pro trial ends ${when}`;
  const { html, text } = renderEmail({
    heading,
    body: [
      `Your ${days}-day free trial ends ${when}${endDate ? `, on ${endDate}` : ''}. No card was needed to start, so nothing will be charged.`,
      'When it ends, Pro stops: tap-to-pay invoice links, estimates with deposits, automatic reminders, and recurring invoices pause. Your account, clients, and invoices stay saved, and the free invoice maker keeps working.',
      `Choose a plan to keep Pro working without a break: ${TRIAL_PRICE_LINE}.`,
      TRIAL_PAYMENTS_LINE,
    ],
    cta: { label: 'Keep Pro', url: `${PRO_CANONICAL_ORIGIN}/upgrade` },
  });
  return { subject: heading, html, text };
}

/** @deprecated The "two days left" email became the "ends tomorrow" email. */
export const proTrialTwoDaysLeftEmail = proTrialEndsTomorrowEmail;

/** Day 1: how to send the first invoice link. */
export function proTrialDayOneEmail(input: { name: string; trialDays?: number }): EmailContent {
  const { html, text } = renderEmail({
    heading: `Send your first invoice link today, ${input.name}`,
    body: [
      `Your ${input.trialDays ?? 7}-day free Pro trial is on, no card needed. The biggest change from a PDF: you send your client a link they can open on their phone and pay from.`,
      '1. Open the invoice maker while signed in. Add your client (with their email) and the job.',
      '2. Tap "Email invoice". Your client gets an email with a link to the invoice.',
      '3. Prefer text? After sending, tap "Copy link", "Send by WhatsApp" or "Send by text". The message is filled in for you.',
      '4. Your client opens the link, sees the total and your Pay buttons, and pays you directly. You confirm the payment in Payments.',
      'Your trial includes 10 client emails (estimates, invoices or change orders) and 20 reminders. Sending the same one again does not count twice, and PDFs are unlimited. Verify your email first so client messages can go out.',
      TRIAL_PAYMENTS_LINE,
    ],
    cta: { label: 'Make an invoice', url: `${PRO_CANONICAL_ORIGIN}/invoice` },
    extraCtas: [
      {
        label: 'How to send an invoice link',
        url: `${PRO_CANONICAL_ORIGIN}/help#send-invoice`,
      },
    ],
  });
  return { subject: 'Send your first invoice link with PaidQuick Pro', html, text };
}

/** Day 3: how tap-to-pay buttons work and where to add payment handles. */
export function proTrialDayThreeEmail(input: { trialDays?: number } = {}): EmailContent {
  const { html, text } = renderEmail({
    heading: 'Let clients pay you in one tap',
    body: [
      'Every invoice link you send shows a Pay button for each payment app you save. Your client taps it and pays you directly in that app. Cash App opens with the amount filled in, and so does PayPal for USD invoices.',
      'To turn the buttons on, open Settings in your dashboard and fill in "Pay Now destinations": your Venmo username, your Cash App $cashtag, your PayPal.Me link, or your Zelle email or phone. Tap "Save Pay Now settings".',
      'When a client pays, they tap to let you know. Check your app, then confirm it in Payments so the invoice is marked paid.',
      `Your ${input.trialDays ?? 7}-day free trial includes 10 client emails (estimates, invoices or change orders) and 20 reminders, no card needed. PDFs are unlimited.`,
      TRIAL_PAYMENTS_LINE,
    ],
    cta: { label: 'Add your payment apps', url: `${PRO_CANONICAL_ORIGIN}/dashboard#settings` },
    extraCtas: [
      {
        label: 'How clients pay an invoice link',
        url: `${PRO_CANONICAL_ORIGIN}/help#send-invoice`,
      },
    ],
  });
  return { subject: 'Add your Venmo and Cash App: let clients pay in one tap', html, text };
}

export function proTrialEndedEmail(input: { trialDays?: number } = {}): EmailContent {
  const { html, text } = renderEmail({
    heading: 'Your PaidQuick Pro trial has ended',
    body: [
      `Your ${input.trialDays ?? 7}-day free trial has ended. No card was needed to start, and Pro features are paused until you choose a plan.`,
      `Your account data is saved, and Free features keep working. Pick up Pro anytime for $${PRO_MONTHLY_PRICE_USD}/month, or $${PRO_YEARLY_PRICE_USD}/year paid once — save ${PRO_YEARLY_SAVINGS_PERCENT}% vs monthly, no auto-renew.`,
      'PaidQuick never processes or holds payments from your clients. Invoice payment options connect to your own Venmo, Cash App, PayPal, or Zelle account.',
    ],
    cta: { label: 'Choose a Pro plan', url: `${PRO_CANONICAL_ORIGIN}/upgrade` },
  });
  return { subject: 'Your PaidQuick Pro trial ended — add a plan', html, text };
}

export function proHolidayAnnualRenewalEmail(input: { renewalAt: Date }): EmailContent {
  const renewalDate = formatProDate(input.renewalAt) ?? 'in 7 days';
  const { html, text } = renderEmail({
    heading: 'Your PaidQuick Pro year ends in 7 days',
    body: [
      `Your PaidQuick Pro year ends on ${renewalDate}. It does not renew automatically.`,
      `To keep Pro, buy another year for $${PRO_YEARLY_PRICE_USD} (paid once, no auto-renew) or switch to $${PRO_MONTHLY_PRICE_USD}/month.`,
      'Your account data stays saved either way.',
    ],
    cta: { label: 'See Pro plans', url: `${PRO_CANONICAL_ORIGIN}/pro` },
  });
  return { subject: 'PaidQuick Pro year ends in 7 days', html, text };
}

export function proHolidayAnnualAccessReminderEmail(input: {
  accessEndsAt: Date;
  daysBeforeEnd: 30 | 7;
}): EmailContent {
  const endDate = formatProDate(input.accessEndsAt) ?? 'the scheduled end date';
  const daysLabel = `${input.daysBeforeEnd} days`;
  const { html, text } = renderEmail({
    heading: `Your PaidQuick Pro access ends in ${daysLabel}`,
    body: [
      `Your prepaid PaidQuick Pro year ends on ${endDate}.`,
      `To keep Pro, buy another year for $${PRO_YEARLY_PRICE_USD} (paid once, no auto-renew) or switch to $${PRO_MONTHLY_PRICE_USD}/month. A new year starts when your current one ends, so you won't lose any days.`,
      'This reminder does not charge you. Your prepaid year does not renew automatically.',
    ],
    cta: {
      label: `Renew for another year — $${PRO_YEARLY_PRICE_USD}`,
      url: `${PRO_CANONICAL_ORIGIN}/pro?plan=annual&continuation=renew`,
    },
    extraCtas: [
      {
        label: `Switch to $${PRO_MONTHLY_PRICE_USD}/month`,
        url: `${PRO_CANONICAL_ORIGIN}/pro?plan=monthly&continuation=renew`,
      },
    ],
  });
  return {
    subject: `Your PaidQuick Pro access ends in ${daysLabel}`,
    html,
    text,
  };
}

/** Owner-only alert for an account signup or a verified guest invoice lead. */
export function ownerLeadAlertEmail(input: {
  email: string;
  occurredAt: Date;
  status: 'account' | 'guest';
  consent: 'opted_in' | 'opted_out' | 'not_opted_in';
}): EmailContent {
  const occurredAtUtc = input.occurredAt.toISOString();
  const statusLabel = input.status === 'account' ? 'Account' : 'Guest';
  const consentLabel = {
    opted_in: 'Opted in',
    opted_out: 'Opted out',
    not_opted_in: 'Not opted in',
  }[input.consent];
  const { html, text } = renderEmail({
    heading: 'New PaidQuick lead',
    body: [
      `Email: ${input.email}`,
      `UTC date: ${occurredAtUtc}`,
      `Status: ${statusLabel}`,
      `Marketing opt-in: ${consentLabel}`,
    ],
    footer: 'Owner-only alert. No message was sent to the lead by this alert path.',
  });
  return { subject: `New PaidQuick ${input.status} lead`, html, text };
}

function formatCents(cents: number, currency = 'USD'): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(cents / 100);
}

function paymentActionLabel(
  method: { key: string; label: string },
  amountCents: number,
  currency: string,
  language: DocumentLanguage,
): string {
  if (method.key === 'cashApp') {
    const amount = formatCents(amountCents, currency).replace(/\.00$/, '');
    return language === 'es' ? `Pagar ${amount} con Cash App` : `Pay ${amount} with Cash App`;
  }
  return language === 'es'
    ? `Pagar con ${localizedPaymentMethodLabel(method.label, language)}`
    : `Pay with ${method.label}`;
}

/** Invoice delivery email with hosted invoice and PDF download links. */
export function invoiceEmail(input: {
  senderName: string;
  clientName: string;
  invoiceNumber: string;
  amountCents: number;
  dueDate: string;
  paymentTermsLabel?: string;
  hostedUrl: string;
  pdfUrl: string;
  portalUrl?: string;
  methods?: Array<{
    key: string;
    label: string;
    value: string;
    actionUrl: string | null;
    prefillNote: string;
  }>;
  paymentAmountCents?: number;
  currency?: string;
  paymentRequest?: { kind: 'deposit' | 'partial'; amountCents: number } | null;
  recurring?: boolean;
  trialAttribution?: boolean;
  language?: DocumentLanguage;
}): EmailContent {
  const language = input.language ?? 'en';
  const spanish = language === 'es';
  const methods = (input.methods ?? [])
    .filter((method) => method.value.trim())
    .map((method) => ({
      ...method,
      label: localizedPaymentMethodLabel(method.label, language),
      prefillNote: localizedPaymentInstructionText(method.prefillNote, language),
    }));
  const methodLines = methods.map((method) => {
    const invoiceReference =
      method.key === 'cashApp'
        ? spanish
          ? ` Incluya la factura ${input.invoiceNumber} en la nota del pago.`
          : ` Use invoice ${input.invoiceNumber} in the payment note.`
        : '';
    return `${method.label}: ${method.value} (${method.prefillNote})${invoiceReference}`;
  });
  const dueDate = formatCustomerDocumentDate(input.dueDate, language);
  const paymentTerms = input.paymentTermsLabel
    ? localizedInvoicePaymentTerms(input.paymentTermsLabel, language)
    : '';
  const { html, text } = renderEmail({
    heading: spanish
      ? `${input.senderName} le envió una factura`
      : `${input.senderName} sent you an invoice`,
    body: [
      spanish ? `Hola ${input.clientName}:` : `Hi ${input.clientName},`,
      spanish
        ? `${input.senderName} le envió la factura ${input.invoiceNumber} por ${formatCents(input.amountCents)}${paymentTerms ? ` (${paymentTerms})` : ''}, con fecha de vencimiento ${dueDate}.`
        : `${input.senderName} sent invoice ${input.invoiceNumber} for ${formatCents(input.amountCents)}, ${paymentTerms ? `${paymentTerms}, ` : ''}due ${dueDate}.`,
      ...(input.paymentRequest
        ? [
            spanish
              ? `El ${input.paymentRequest.kind === 'deposit' ? 'depósito' : 'pago parcial'} solicitado es de ${formatCents(input.paymentRequest.amountCents)}.`
              : `The requested ${input.paymentRequest.kind === 'deposit' ? 'deposit' : 'partial payment'} is ${formatCents(input.paymentRequest.amountCents)}.`,
          ]
        : []),
      ...(input.recurring
        ? [
            spanish
              ? 'Esta factura forma parte de un calendario de pagos recurrentes.'
              : 'This is part of a recurring retainer schedule.',
          ]
        : []),
      spanish
        ? 'Revise la factura en el enlace seguro de abajo. Pague mediante el proveedor o las instrucciones que eligió quien la envía y luego seleccione “Ya pagué” en la factura para que pueda confirmar el pago. PaidQuick no procesa ni retiene pagos. El dinero va directamente al profesional mediante el proveedor seleccionado por quien envía la factura.'
        : 'Review the invoice using the secure hosted link below. Pay through the sender’s chosen provider or instructions, then use “I’ve paid” on the hosted invoice so the sender can confirm it. PaidQuick does not process or verify external payments. Money goes directly to the freelancer through the sender’s selected provider. PaidQuick never holds or touches it.',
      ...(input.portalUrl
        ? [
            spanish
              ? 'Use su portal privado de facturas para ver esta factura y las futuras que se envíen a este correo.'
              : 'Use your private client invoice portal to see this invoice and future invoices sent to this email address.',
          ]
        : []),
      ...(methodLines.length
        ? [spanish ? 'Métodos de pago disponibles:' : 'Available payment methods:', ...methodLines]
        : []),
    ],
    cta: { label: spanish ? 'Ver factura' : 'View invoice', url: input.hostedUrl },
    extraCtas: methods
      .map((method) => ({
        label: method.actionUrl
          ? paymentActionLabel(
              method,
              input.paymentAmountCents ?? input.amountCents,
              input.currency ?? 'USD',
              language,
            )
          : spanish
            ? `Ver instrucciones de ${method.label}`
            : `View ${method.label} instructions`,
        url: method.actionUrl ?? `${input.hostedUrl}#payment-method-${method.key}`,
      }))
      .concat(
        [{ label: spanish ? 'Descargar PDF' : 'Download PDF', url: input.pdfUrl }],
        input.portalUrl
          ? [
              {
                label: spanish ? 'Abrir portal de facturas' : 'Open client invoice portal',
                url: input.portalUrl,
              },
            ]
          : [],
      ),
    footer: input.trialAttribution
      ? spanish
        ? 'Enviado con PaidQuick'
        : 'Sent with PaidQuick'
      : spanish
        ? 'Esta factura se preparó con PaidQuick y se envió en nombre de quien la emite.'
        : 'This invoice was prepared with PaidQuick and sent on behalf of the sender.',
  });
  return {
    subject: spanish
      ? `${input.senderName} le envió la factura ${input.invoiceNumber}`
      : `${input.senderName} sent invoice ${input.invoiceNumber}`,
    html,
    text,
  };
}

/** Secure client review email for a Pro estimate. */
export function estimateEmail(input: {
  senderName: string;
  clientName: string;
  estimateNumber: string;
  amountCents: number;
  depositCents: number | null;
  reviewUrl: string;
  trialAttribution?: boolean;
  language?: DocumentLanguage;
}): EmailContent {
  const spanish = input.language === 'es';
  const { html, text } = renderEmail({
    heading: spanish
      ? `${input.senderName} le envió una cotización`
      : `${input.senderName} sent you an estimate`,
    body: [
      spanish ? `Hola ${input.clientName}:` : `Hi ${input.clientName},`,
      spanish
        ? `${input.senderName} le envió la cotización ${input.estimateNumber} por ${formatCents(input.amountCents)}.`
        : `${input.senderName} sent estimate ${input.estimateNumber} for ${formatCents(input.amountCents)}.`,
      spanish
        ? 'Revise la cotización en el enlace seguro de abajo. Puede aprobarla o rechazarla desde la página, sin crear una cuenta ni realizar un pago para enviar su decisión.'
        : 'Review the estimate using the secure link below. Approve or reject it from the hosted page; no client account or payment is needed to submit your decision.',
      ...(input.depositCents !== null
        ? [
            spanish
              ? 'Si se solicita un depósito, el pago va directamente al profesional mediante el proveedor seleccionado. PaidQuick no procesa ni retiene pagos.'
              : 'If a deposit is requested, it goes directly to the freelancer through the selected provider. PaidQuick never holds or touches the money.',
          ]
        : []),
    ],
    cta: { label: spanish ? 'Revisar cotización' : 'Review estimate', url: input.reviewUrl },
    footer: input.trialAttribution
      ? spanish
        ? 'Enviado con PaidQuick'
        : 'Sent with PaidQuick'
      : spanish
        ? 'Esta cotización se preparó con PaidQuick y se envió en nombre de quien la emite.'
        : 'This estimate was prepared with PaidQuick and sent on behalf of the sender.',
  });
  return {
    subject: spanish
      ? `${input.senderName} le envió la cotización ${input.estimateNumber}`
      : `${input.senderName} sent estimate ${input.estimateNumber}`,
    html,
    text,
  };
}

/** Pro change order: extra work and a new price on an approved estimate, sent for approval. */
export function changeOrderEmail(input: {
  senderName: string;
  clientName: string;
  estimateNumber: string;
  changeOrderNumber: string;
  changeTotalCents: number;
  newTotalCents: number;
  reviewUrl: string;
  language?: DocumentLanguage;
  /** Optional deposit the client pays after approving this change. */
  depositCents?: number | null;
}): EmailContent {
  const spanish = input.language === 'es';
  const depositLine =
    input.depositCents && input.depositCents > 0
      ? spanish
        ? `Si la aprueba, se pide un anticipo de ${formatCents(input.depositCents)} por este cambio. Las opciones de pago aparecen en el mismo enlace después de aprobar.`
        : `If you approve, a ${formatCents(input.depositCents)} deposit is requested for this change. Payment options appear on the same link after you approve.`
      : null;
  const change =
    input.changeTotalCents < 0
      ? `-${formatCents(Math.abs(input.changeTotalCents))}`
      : `+${formatCents(input.changeTotalCents)}`;
  const { html, text } = renderEmail({
    heading: spanish
      ? `${input.senderName} le envió una orden de cambio`
      : `${input.senderName} sent you a change order`,
    body: [
      spanish ? `Hola ${input.clientName}:` : `Hi ${input.clientName},`,
      spanish
        ? `${input.senderName} propone la orden de cambio ${input.changeOrderNumber} a la cotización aprobada ${input.estimateNumber}: ${change}. El nuevo total del trabajo sería ${formatCents(input.newTotalCents)}.`
        : `${input.senderName} proposed change order ${input.changeOrderNumber} to approved estimate ${input.estimateNumber}: ${change}. The new job total would be ${formatCents(input.newTotalCents)}.`,
      ...(depositLine ? [depositLine] : []),
      spanish
        ? 'Revise el trabajo y el precio en el enlace seguro de abajo y apruébelo o rechácelo. No necesita crear una cuenta.'
        : 'Review the work and price using the secure link below, then approve or decline it. No account is needed.',
    ],
    cta: {
      label: spanish ? 'Revisar orden de cambio' : 'Review change order',
      url: input.reviewUrl,
    },
    footer: spanish
      ? 'Esta orden de cambio se preparó con PaidQuick y se envió en nombre de quien la emite.'
      : 'This change order was prepared with PaidQuick and sent on behalf of the sender.',
  });
  return {
    subject: spanish
      ? `Orden de cambio ${input.changeOrderNumber} de ${input.senderName} (${input.estimateNumber})`
      : `Change order ${input.changeOrderNumber} from ${input.senderName} (${input.estimateNumber})`,
    html,
    text,
  };
}

type InvoiceReminderKind = 'before_due_3' | 'due' | 'overdue_3' | 'overdue_7' | 'overdue_14';

function reminderStatusLine(kind: InvoiceReminderKind, language: DocumentLanguage): string {
  if (language === 'es') {
    switch (kind) {
      case 'before_due_3':
        return 'La factura vence en 3 días.';
      case 'due':
        return 'Este es un recordatorio: la factura vence hoy.';
      case 'overdue_3':
        return 'La factura tiene 3 días de atraso. Revise el saldo cuando pueda.';
      case 'overdue_7':
        return 'La factura tiene 7 días de atraso. Revise el saldo a la brevedad.';
      case 'overdue_14':
        return 'La factura tiene 14 días de atraso. Revise el saldo o comuníquese con quien la emitió si tiene preguntas.';
    }
  }
  switch (kind) {
    case 'before_due_3':
      return 'Your invoice is due in 3 days.';
    case 'due':
      return 'This is a reminder that the invoice is due today.';
    case 'overdue_3':
      return 'This invoice is 3 days overdue. Please review the balance when you can.';
    case 'overdue_7':
      return 'This invoice is 7 days overdue. Please review the balance at your earliest convenience.';
    case 'overdue_14':
      return 'This invoice is 14 days overdue. Please review the balance or contact the sender if you have questions.';
  }
}

/** Configurable reminder email with a system context block that is always retained. */
export function invoiceReminderEmail(input: {
  kind: InvoiceReminderKind;
  senderName: string;
  clientName: string;
  invoiceNumber: string;
  amountCents: number;
  currency?: string;
  dueDate: string;
  hostedUrl: string;
  optOutUrl: string;
  subjectTemplate: string;
  bodyTemplate: string;
  trialAttribution?: boolean;
  language?: DocumentLanguage;
}): EmailContent {
  const language = input.language ?? 'en';
  const spanish = language === 'es';
  const customLines = input.bodyTemplate
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      if (!spanish) return line;
      const defaultBody =
        /^This is a friendly reminder about invoice (.+) for (.+), due (.+)\.$/.exec(line);
      return defaultBody
        ? `Este es un recordatorio cordial sobre la factura ${defaultBody[1]} por ${defaultBody[2]}, con vencimiento el ${formatCustomerDocumentDate(defaultBody[3] ?? '', language)}.`
        : line;
    });
  const statusLine = reminderStatusLine(input.kind, language);
  const dueDate = formatCustomerDocumentDate(input.dueDate, language);
  const defaultSubject = /^Reminder: invoice (.+) is due (.+)$/.exec(input.subjectTemplate);
  const subject =
    spanish && defaultSubject
      ? `Recordatorio: la factura ${defaultSubject[1]} vence el ${formatCustomerDocumentDate(defaultSubject[2] ?? '', language)}`
      : input.subjectTemplate;
  const { html, text } = renderEmail({
    heading: statusLine,
    body: [
      spanish ? `Hola ${input.clientName}:` : `Hi ${input.clientName},`,
      statusLine,
      ...customLines,
      spanish
        ? `${input.senderName} le da seguimiento a la factura ${input.invoiceNumber}, con un saldo pendiente de ${formatCents(input.amountCents, input.currency)} y vencimiento el ${dueDate}.`
        : `${input.senderName} is following up on invoice ${input.invoiceNumber} with a current remaining balance of ${formatCents(input.amountCents, input.currency)}, due ${dueDate}.`,
      spanish
        ? 'Use el enlace seguro de la factura para revisar los datos y las instrucciones de pago. El dinero va directamente al profesional mediante el proveedor elegido. PaidQuick no procesa ni retiene pagos.'
        : 'Please use the secure hosted invoice link below to review the invoice and payment instructions. Money goes directly to the freelancer through their chosen provider. PaidQuick never holds or touches it.',
    ],
    cta: { label: spanish ? 'Ver factura' : 'View hosted invoice', url: input.hostedUrl },
    footer: input.trialAttribution
      ? spanish
        ? 'Enviado con PaidQuick'
        : 'Sent with PaidQuick'
      : spanish
        ? 'PaidQuick envió este recordatorio en nombre de quien emite la factura.'
        : 'This reminder was sent by PaidQuick on behalf of the invoice sender.',
    footerLinks: [
      {
        label: spanish
          ? 'Cancelar los recordatorios automáticos de esta factura'
          : 'Unsubscribe from automatic reminders for this invoice',
        url: input.optOutUrl,
      },
    ],
  });
  return { subject, html, text };
}

/** One-time reminder with the invoice's current unpaid balance. */
export function manualInvoiceReminderEmail(input: {
  senderName: string;
  clientName: string;
  invoiceNumber: string;
  remainingCents: number;
  currency: string;
  hostedUrl: string;
  trialAttribution?: boolean;
  language?: DocumentLanguage;
}): EmailContent {
  const remaining = formatCents(input.remainingCents, input.currency);
  const spanish = input.language === 'es';
  const { html, text } = renderEmail({
    heading: spanish
      ? `Recordatorio sobre la factura ${input.invoiceNumber}`
      : `A reminder about invoice ${input.invoiceNumber}`,
    body: [
      spanish ? `Hola ${input.clientName}:` : `Hi ${input.clientName},`,
      spanish
        ? `Este es un recordatorio cordial de ${input.senderName} sobre la factura ${input.invoiceNumber}. El saldo pendiente es ${remaining}.`
        : `This is a friendly reminder from ${input.senderName} about invoice ${input.invoiceNumber}. The current remaining balance is ${remaining}.`,
      spanish
        ? 'Use el enlace seguro de la factura para revisar el saldo y las opciones de pago. PaidQuick no procesa ni retiene pagos.'
        : 'Use the secure hosted invoice link below to review the balance and payment options.',
    ],
    cta: {
      label: spanish ? 'Revisar y pagar la factura' : 'Review and pay invoice',
      url: input.hostedUrl,
    },
    footer: input.trialAttribution
      ? spanish
        ? 'Enviado con PaidQuick'
        : 'Sent with PaidQuick'
      : spanish
        ? 'PaidQuick envió este recordatorio en nombre de quien emite la factura.'
        : 'This reminder was sent by PaidQuick on behalf of the invoice sender.',
  });
  return {
    subject: spanish
      ? `Recordatorio: la factura ${input.invoiceNumber} tiene un saldo pendiente`
      : `Reminder: invoice ${input.invoiceNumber} has a remaining balance`,
    html,
    text,
  };
}

export function paymentReportedEmail(input: {
  senderName: string;
  clientName: string;
  invoiceNumber: string;
  amountCents: number;
  currency?: string;
  method: string;
  dashboardUrl: string;
}): EmailContent {
  const { html, text } = renderEmail({
    heading: 'Payment reported for your invoice',
    body: [
      `${input.clientName} reported ${formatCents(input.amountCents, input.currency)} paid for invoice ${input.invoiceNumber} using ${input.method}.`,
      'This is a client report, not provider verification. The money goes directly to the freelancer through the chosen provider; PaidQuick never holds or touches it. Review the payment through your chosen provider before confirming it in PaidQuick.',
    ],
    cta: { label: 'Review and confirm payment', url: input.dashboardUrl },
    footer: `You received this notification for ${input.senderName}.`,
  });
  return { subject: `Payment reported for invoice ${input.invoiceNumber}`, html, text };
}

export function estimateDepositReportedEmail(input: {
  senderName: string;
  clientName: string;
  estimateNumber: string;
  amountCents: number;
  currency?: string;
  method: string;
  dashboardUrl: string;
}): EmailContent {
  const { html, text } = renderEmail({
    heading: 'Estimate deposit reported',
    body: [
      `${input.clientName} reported ${formatCents(input.amountCents, input.currency)} paid toward estimate ${input.estimateNumber} using ${input.method}.`,
      'This is a client report, not provider verification. The money goes directly to the freelancer through the chosen provider; PaidQuick never holds or touches it. Review the payment through your chosen provider before confirming it in PaidQuick.',
    ],
    cta: { label: 'Review and confirm deposit', url: input.dashboardUrl },
    footer: `You received this notification for ${input.senderName}.`,
  });
  return {
    subject: `Deposit reported for estimate ${input.estimateNumber}`,
    html,
    text,
  };
}

/** Owner notification: a client reported paying a change order deposit. */
export function changeOrderDepositReportedEmail(input: {
  senderName: string;
  clientName: string;
  estimateNumber: string;
  changeOrderNumber: string;
  amountCents: number;
  currency?: string;
  method: string;
  dashboardUrl: string;
}): EmailContent {
  const { html, text } = renderEmail({
    heading: 'Change order deposit reported',
    body: [
      `${input.clientName} reported ${formatCents(input.amountCents, input.currency)} paid toward change order ${input.changeOrderNumber} on estimate ${input.estimateNumber} using ${input.method}.`,
      'This is a client report, not provider verification. The money goes directly to you through the chosen provider; PaidQuick never holds or touches it. Check the payment in that app, then confirm it in PaidQuick under Estimates > Change orders.',
    ],
    cta: { label: 'Review and confirm deposit', url: input.dashboardUrl },
    footer: `You received this notification for ${input.senderName}.`,
  });
  return {
    subject: `Deposit reported for change order ${input.changeOrderNumber} (${input.estimateNumber})`,
    html,
    text,
  };
}

export function paidReceiptEmail(input: {
  clientName: string;
  senderName: string;
  invoiceNumber: string;
  amountCents: number;
  hostedUrl: string;
  portalUrl?: string;
  language?: DocumentLanguage;
}): EmailContent {
  if (input.language === 'es') {
    const { html, text } = renderEmail({
      heading: 'Pago recibido',
      body: [
        `Hola ${input.clientName}:`,
        `Su pago de ${formatCents(input.amountCents)} de la factura ${input.invoiceNumber} fue directamente a ${input.senderName}. PaidQuick no procesa ni retiene pagos.`,
        'Guarde este recibo para sus registros. Puede volver a abrir la factura para ver el saldo actual.',
      ],
      cta: { label: 'Ver factura', url: input.hostedUrl },
      extraCtas: input.portalUrl
        ? [{ label: 'Abrir portal de facturas', url: input.portalUrl }]
        : undefined,
      footer: 'PaidQuick envió este recibo en nombre de quien emite la factura.',
    });
    return { subject: `Pago recibido de la factura ${input.invoiceNumber}`, html, text };
  }
  const { html, text } = renderEmail({
    heading: 'Payment received',
    body: [
      `Hi ${input.clientName},`,
      `Your payment of ${formatCents(input.amountCents)} for invoice ${input.invoiceNumber} went directly to ${input.senderName}. PaidQuick never holds or touches the money.`,
      'Keep this receipt for your records. You can revisit the hosted invoice for the current balance.',
    ],
    cta: { label: 'View hosted invoice', url: input.hostedUrl },
    extraCtas: input.portalUrl
      ? [{ label: 'Open client invoice portal', url: input.portalUrl }]
      : undefined,
    footer: 'This receipt was sent by PaidQuick on behalf of the invoice sender.',
  });
  return { subject: `Payment received for invoice ${input.invoiceNumber}`, html, text };
}

export function youGotPaidEmail(input: {
  senderName: string;
  clientName: string;
  invoiceNumber: string;
  amountCents: number;
  dashboardUrl: string;
}): EmailContent {
  const { html, text } = renderEmail({
    heading: 'You got paid',
    body: [
      `A payment of ${formatCents(input.amountCents)} from ${input.clientName} was recorded for invoice ${input.invoiceNumber}.`,
      'The money goes directly to the freelancer through the chosen provider. PaidQuick never holds or touches it. PaidQuick keeps the invoice payment status available in your Pro dashboard.',
    ],
    cta: { label: 'Open payment activity', url: input.dashboardUrl },
    footer: `You received this notification for ${input.senderName}.`,
  });
  return { subject: `You got paid on invoice ${input.invoiceNumber}`, html, text };
}
