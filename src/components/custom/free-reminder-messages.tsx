// @polsia:user-owned — free "copy a polite reminder" panel under the free invoice editor.
'use client';

import { ArrowRight, Check, Copy, Mail, MessageCircle, MessageSquareText } from 'lucide-react';
import Link from 'next/link';
import posthog from 'posthog-js';
import { useEffect, useMemo, useState } from 'react';
import { INVOICE_TRIAL_SIGNUP_HREF } from '@/components/custom/invoice-download-signup-prompt';
import { useClientHref } from '@/components/custom/protected-email-link';
import { useUiLanguage } from '@/components/custom/ui-language';
import {
  buildReminderMessage,
  mailtoHref,
  REMINDER_TONES,
  type ReminderLanguage,
  type ReminderMessageInput,
  type ReminderTone,
  reminderSubject,
  smsHref,
  whatsappHref,
} from '@/lib/business/reminder-messages';
import styles from './free-reminder-messages.module.css';

function track(event: string, properties?: Record<string, string>): void {
  try {
    if (posthog.__loaded) posthog.capture(event, properties);
  } catch {
    // Analytics must never affect the page.
  }
}

const COPY = {
  en: {
    summary: 'Customer hasn’t paid? Copy a polite reminder (free)',
    intro:
      'Pick a tone, edit if you like, then copy it or send it by text, WhatsApp or email. Free, no account needed.',
    tones: { friendly: 'Friendly', firm: 'Firm', final: 'Final notice' } as Record<
      ReminderTone,
      string
    >,
    toneHints: {
      friendly: 'Before or on the due date',
      firm: 'A few days late',
      final: 'Still unpaid after reminders',
    } as Record<ReminderTone, string>,
    messageLabel: 'Reminder message',
    messageLanguage: 'Message language',
    copy: 'Copy message',
    copied: 'Copied',
    text: 'Text',
    whatsapp: 'WhatsApp',
    email: 'Email',
    kitLink: 'Still not paid? See the free next-steps guide and letter templates',
    proTitle: 'Tired of asking?',
    proBody:
      'PaidQuick Pro sends reminders for you on a schedule: 3 days before the due date, on the due date, and 3, 7 and 14 days after.',
    proCta: 'Try Pro free for 7 days',
    proNote: 'No card needed. Then $5/month or $39/year.',
  },
  es: {
    summary: '¿El cliente no ha pagado? Copia un recordatorio amable (gratis)',
    intro:
      'Elige un tono, edítalo si quieres y cópialo o envíalo por mensaje de texto, WhatsApp o correo. Gratis, sin cuenta.',
    tones: { friendly: 'Amable', firm: 'Firme', final: 'Aviso final' } as Record<
      ReminderTone,
      string
    >,
    toneHints: {
      friendly: 'Antes o el día del vencimiento',
      firm: 'Unos días de retraso',
      final: 'Sigue sin pagar después de recordatorios',
    } as Record<ReminderTone, string>,
    messageLabel: 'Mensaje de recordatorio',
    messageLanguage: 'Idioma del mensaje',
    copy: 'Copiar mensaje',
    copied: 'Copiado',
    text: 'Mensaje',
    whatsapp: 'WhatsApp',
    email: 'Correo',
    kitLink: '¿Sigue sin pagar? Mira la guía gratis de próximos pasos y las cartas modelo',
    proTitle: '¿Cansado de pedir el pago?',
    proBody:
      'PaidQuick Pro envía los recordatorios por ti según un calendario: 3 días antes del vencimiento, el mismo día y 3, 7 y 14 días después.',
    proCta: 'Prueba Pro gratis 7 días',
    proNote: 'Sin tarjeta. Luego $5/mes o $39/año.',
  },
} as const;

export const NOT_PAID_GUIDE_HREF = { en: '/help/customer-not-paying', es: '/es/cliente-no-paga' };

interface FreeReminderMessagesProps extends ReminderMessageInput {
  /** Language of the invoice document; the message defaults to it. */
  documentLanguage: ReminderLanguage;
  clientEmail?: string;
  /** Hide the Pro upsell for people who already have Pro. */
  isPro?: boolean;
}

export function FreeReminderMessages({
  documentLanguage,
  clientEmail = '',
  isPro = false,
  ...input
}: FreeReminderMessagesProps) {
  const { language: uiLanguage } = useUiLanguage();
  const t = COPY[uiLanguage === 'es' ? 'es' : 'en'];
  const [open, setOpen] = useState(false);
  const [tone, setTone] = useState<ReminderTone>('friendly');
  const [messageLanguage, setMessageLanguage] = useState<ReminderLanguage>(documentLanguage);
  const { businessName, clientName, invoiceNumber, amount, dueDate } = input;
  const generated = useMemo(
    () =>
      buildReminderMessage(tone, messageLanguage, {
        businessName,
        clientName,
        invoiceNumber,
        amount,
        dueDate,
      }),
    [tone, messageLanguage, businessName, clientName, invoiceNumber, amount, dueDate],
  );
  const [message, setMessage] = useState(generated);
  const [copied, setCopied] = useState(false);

  useEffect(() => setMessageLanguage(documentLanguage), [documentLanguage]);
  useEffect(() => setMessage(generated), [generated]);
  useEffect(() => {
    if (open) track('free_reminder_opened');
  }, [open]);

  const email = clientEmail.includes('@') ? clientEmail.trim() : '';
  const subject = reminderSubject(messageLanguage, input.invoiceNumber);
  // mailto: is added in the browser only, so Cloudflare's email obfuscation can't rewrite it
  // into a /cdn-cgi/l/email-protection link in the server HTML.
  const emailHref = useClientHref(mailtoHref(subject, message, email));

  async function copyMessage() {
    try {
      await navigator.clipboard.writeText(message);
    } catch {
      const area = document.createElement('textarea');
      area.value = message;
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      area.remove();
    }
    setCopied(true);
    track('free_reminder_sent', { channel: 'copy', tone, language: messageLanguage });
    window.setTimeout(() => setCopied(false), 2000);
  }

  return (
    <details
      className={styles.panel}
      open={open}
      onToggle={(event) => setOpen((event.currentTarget as HTMLDetailsElement).open)}
    >
      <summary className={styles.summary}>
        <MessageSquareText aria-hidden="true" className={styles.summaryIcon} />
        <span>{t.summary}</span>
      </summary>
      <div className={styles.body}>
        <p className={styles.intro}>{t.intro}</p>
        <fieldset className={styles.tones}>
          <legend className="sr-only">{t.messageLabel}</legend>
          {REMINDER_TONES.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={tone === value}
              className={`${styles.tone} ${tone === value ? styles.toneActive : ''}`}
              onClick={() => setTone(value)}
            >
              <strong>{t.tones[value]}</strong>
              <span>{t.toneHints[value]}</span>
            </button>
          ))}
        </fieldset>
        <div className={styles.langRow}>
          <span>{t.messageLanguage}:</span>
          {(['en', 'es'] as const).map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={messageLanguage === value}
              className={`${styles.langButton} ${messageLanguage === value ? styles.langActive : ''}`}
              onClick={() => setMessageLanguage(value)}
            >
              {value === 'en' ? 'English' : 'Español'}
            </button>
          ))}
        </div>
        <label className={styles.label}>
          <span className="sr-only">{t.messageLabel}</span>
          <textarea
            className={styles.message}
            value={message}
            rows={7}
            onChange={(event) => setMessage(event.target.value)}
          />
        </label>
        <div className={styles.actions}>
          <button type="button" className={styles.primary} onClick={copyMessage}>
            {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
            {copied ? t.copied : t.copy}
          </button>
          <a
            className={styles.secondary}
            href={smsHref(message)}
            onClick={() =>
              track('free_reminder_sent', { channel: 'sms', tone, language: messageLanguage })
            }
          >
            <MessageSquareText aria-hidden="true" />
            {t.text}
          </a>
          <a
            className={styles.secondary}
            href={whatsappHref(message)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() =>
              track('free_reminder_sent', { channel: 'whatsapp', tone, language: messageLanguage })
            }
          >
            <MessageCircle aria-hidden="true" />
            {t.whatsapp}
          </a>
          <a
            className={styles.secondary}
            href={emailHref}
            onClick={() =>
              track('free_reminder_sent', { channel: 'email', tone, language: messageLanguage })
            }
          >
            <Mail aria-hidden="true" />
            {t.email}
          </a>
        </div>
        {tone === 'final' ? (
          <Link
            className={styles.kitLink}
            href={NOT_PAID_GUIDE_HREF[uiLanguage === 'es' ? 'es' : 'en']}
            onClick={() => track('not_paid_guide_clicked', { from: 'free_reminder' })}
          >
            {t.kitLink}
            <ArrowRight aria-hidden="true" />
          </Link>
        ) : null}
        {isPro ? null : (
          <div className={styles.pro}>
            <p className={styles.proTitle}>{t.proTitle}</p>
            <p className={styles.proBody}>{t.proBody}</p>
            <Link
              className={styles.proCta}
              href={INVOICE_TRIAL_SIGNUP_HREF}
              data-paidquick-funnel="free-trial-cta"
              onClick={() => track('free_reminder_pro_clicked')}
            >
              {t.proCta}
              <ArrowRight aria-hidden="true" />
            </Link>
            <p className={styles.proNote}>{t.proNote}</p>
          </div>
        )}
      </div>
    </details>
  );
}
