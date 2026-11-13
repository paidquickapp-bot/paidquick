// @polsia:user-owned — public PaidQuick editorial article.
import type { Metadata } from 'next';
import Link from 'next/link';
import { JsonLd } from '@/components/custom/seo/structured-data';
import { seoMetadata } from '@/lib/seo';
import {
  ArticleList,
  ArticleSection,
  ArticleShell,
  articleLinkClass,
} from '../_components/article-shell';

const articleSlug = 'how-to-write-a-payment-reminder-message';
const articleTitle =
  'How to Write a Payment Reminder for an Unpaid Invoice (Free Messages to Copy)';
const articleDescription =
  'When to send each payment reminder, three polite messages you can copy (friendly, firm and final notice) in English and Spanish, and what to do if the client still does not pay.';
const articlePath = `/blog/${articleSlug}`;
const ctaHref = `/invoice?utm_source=blog&utm_medium=article&utm_campaign=${articleSlug}`;

export const metadata: Metadata = seoMetadata({
  title: articleTitle,
  description: articleDescription,
  path: articlePath,
  type: 'article',
});

const contents = [
  { label: 'The short answer', id: 'short-answer' },
  { label: 'When to send each reminder', id: 'timing' },
  { label: 'Three messages to copy', id: 'messages' },
  { label: 'The same messages in Spanish', id: 'spanish' },
  { label: 'Make one free in PaidQuick', id: 'free' },
  { label: 'Automatic reminders with Pro', id: 'pro' },
  { label: 'Still not paid?', id: 'still-unpaid' },
  { label: 'FAQ', id: 'faq' },
];

const faqs = [
  {
    question: 'How soon can I send a payment reminder?',
    answer:
      'A friendly heads-up a few days before the due date is normal and helps people plan. The first real follow-up usually goes out on the due date or a day or two after. Give the client a few days between messages so each one feels reasonable.',
  },
  {
    question: 'Is a text message or an email better?',
    answer:
      'Use the channel the client already uses with you. Some clients answer a text faster than an email; businesses may want an email they can forward to whoever pays the bills. Either way, include the invoice number, the amount and how to pay.',
  },
  {
    question: 'What should a final notice say?',
    answer:
      'Keep it calm and factual: the invoice number, the amount, the original due date, a new date to pay by (for example 10 days out), an offer to set up a payment plan, and that you will take the next steps to collect if you do not hear back. Do not threaten, insult or contact the client’s employer or family.',
  },
  {
    question: 'Does PaidQuick send reminders for free?',
    answer:
      'The free invoice page writes the reminder message for you, and you copy it or send it yourself by text, WhatsApp or email. Automatic reminders that go out on a schedule without you are part of PaidQuick Pro.',
  },
  {
    question: 'Can I send the reminder in Spanish?',
    answer:
      'Yes. On the free invoice page, pick Español under message language and the reminder is written in Spanish. You can also set the invoice itself to Spanish so its labels change. PaidQuick does not translate the job descriptions you type, so write those in the language your client reads.',
  },
];

const timingRows = [
  {
    when: '3 days before the due date',
    tone: 'Friendly',
    goal: 'A heads-up so the payment is not forgotten',
  },
  { when: 'On the due date', tone: 'Friendly', goal: 'A simple "due today" with how to pay' },
  {
    when: '3 to 7 days late',
    tone: 'Firm',
    goal: 'Ask for payment today or a date you can expect it',
  },
  {
    when: 'About 14 days late, after earlier reminders',
    tone: 'Final notice',
    goal: 'A pay-by date (for example 10 days out) or a payment plan',
  },
  {
    when: 'Still unpaid after the final notice',
    tone: 'Next steps',
    goal: 'Call, offer a written plan, then a demand letter',
  },
] as const;

const messagesEn = [
  {
    tone: 'Friendly (before or on the due date)',
    text: 'Hi Maria, just a friendly reminder that invoice 1042 for $1,250.00 is due Nov 20, 2026. Payment options are on the invoice. Let me know if you have any questions. Thank you!\n\nRivera Painting Co.',
  },
  {
    tone: 'Firm (a few days late)',
    text: 'Hi Maria, invoice 1042 for $1,250.00 was due Nov 20, 2026 and is still unpaid. Could you send payment today, or let me know when I can expect it? Payment options are on the invoice. Thank you.\n\nRivera Painting Co.',
  },
  {
    tone: 'Final notice (still unpaid after reminders)',
    text: 'Hi Maria, this is a final notice for invoice 1042 for $1,250.00, which was due Nov 20, 2026. Please pay by Dec 14, 2026 or contact me to set up a payment plan. If I don’t hear back, I’ll need to take the next steps to collect this balance.\n\nRivera Painting Co.',
  },
] as const;

const messagesEs = [
  {
    tone: 'Amable',
    text: 'Hola Maria, le recuerdo amablemente que la factura 1042 por $1,250.00 vence el 20 de noviembre de 2026. Las opciones de pago están en la factura. Si tiene alguna pregunta, con gusto le ayudo. ¡Gracias!\n\nRivera Painting Co.',
  },
  {
    tone: 'Firme',
    text: 'Hola Maria, la factura 1042 por $1,250.00 venció el 20 de noviembre de 2026 y sigue pendiente. ¿Podría enviar el pago hoy o decirme cuándo puedo esperarlo? Las opciones de pago están en la factura. Gracias.\n\nRivera Painting Co.',
  },
  {
    tone: 'Aviso final',
    text: 'Hola Maria, este es un aviso final sobre la factura 1042 por $1,250.00, que venció el 20 de noviembre de 2026. Por favor pague a más tardar el 14 de diciembre de 2026 o comuníquese conmigo para acordar un plan de pagos. Si no recibo respuesta, tendré que tomar los siguientes pasos para cobrar este saldo.\n\nRivera Painting Co.',
  },
] as const;

function MessageCard({ tone, text, lang }: { tone: string; text: string; lang: 'en' | 'es' }) {
  return (
    <figure className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
      <figcaption className="border-b border-border px-5 py-3 text-sm font-semibold text-primary sm:px-6">
        {tone}
      </figcaption>
      <p lang={lang} className="whitespace-pre-line px-5 py-4 text-base leading-7 sm:px-6">
        {text}
      </p>
    </figure>
  );
}

export default function PaymentReminderMessagePage() {
  return (
    <ArticleShell
      eyebrow="PaidQuick payment guide"
      title={articleTitle}
      description={articleDescription}
      path={articlePath}
      dek="The job is done, the invoice is sent, and the money has not come in. Here is when to follow up, exactly what to say, and how to stay polite without being a pushover."
      lead={
        <>
          <p>
            <strong>Short answer:</strong> send a short, friendly reminder just before or on the due
            date, a firmer one a few days after, and a final notice with a clear pay-by date about
            two weeks late. Every message should name the <strong>invoice number</strong>, the{' '}
            <strong>amount</strong>, the <strong>due date</strong> and point to{' '}
            <strong>how to pay</strong>, and nothing else.
          </p>
          <p>
            A calm reminder at the right time keeps things friendly and gives the client an easy way
            to pay. Below is a timing table, three messages you can copy in English and Spanish, and
            what to do if the client still does not pay.
          </p>
        </>
      }
      contents={contents}
      ctaTitle="Write your reminder now"
      ctaBody="Open the free invoice, fill in the job, and copy a polite reminder in English or Spanish. Free, no signup."
      ctaHref={ctaHref}
    >
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: faqs.map((faq) => ({
            '@type': 'Question',
            name: faq.question,
            acceptedAnswer: { '@type': 'Answer', text: faq.answer },
          })),
        }}
      />

      <ArticleSection id="short-answer" title="The short answer">
        <p>A good payment reminder is short and specific. It includes:</p>
        <ArticleList
          items={[
            <>
              <strong>The client&apos;s name</strong> and your business name, so it does not look
              like spam.
            </>,
            <>
              <strong>The invoice number and amount</strong>, so they can find it and match it to
              the job.
            </>,
            <>
              <strong>The due date</strong> (or the date it was due).
            </>,
            <>
              <strong>How to pay</strong>, or a pointer to the payment options on the invoice.
            </>,
            <>
              <strong>One clear ask</strong>: pay by a date, or tell you when they can.
            </>,
          ]}
        />
        <p>
          Leave out guilt, long explanations and anything that sounds like a threat. If the invoice
          itself is unclear, fix that first: see{' '}
          <Link
            href="/blog/how-to-write-an-invoice-that-makes-payment-clear"
            className={articleLinkClass}
          >
            how to write an invoice that makes payment clear
          </Link>
          .
        </p>
      </ArticleSection>

      <ArticleSection id="timing" title="When to send each reminder">
        <p>
          There is no legal rule for timing; this is a simple schedule many service businesses use.
          Adjust it to the terms you agreed with the client.
        </p>
        <div className="overflow-x-auto rounded-3xl border border-border bg-card shadow-sm">
          <table className="w-full text-left text-base leading-7">
            <caption className="sr-only">When to send each payment reminder</caption>
            <thead className="bg-secondary/55 text-sm text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold sm:px-6">
                  When
                </th>
                <th scope="col" className="px-4 py-3 font-semibold sm:px-6">
                  Tone
                </th>
                <th scope="col" className="px-4 py-3 font-semibold sm:px-6">
                  Goal
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {timingRows.map((row) => (
                <tr key={row.when}>
                  <td className="px-4 py-4 align-top sm:px-6">{row.when}</td>
                  <td className="px-4 py-4 align-top font-semibold sm:px-6">{row.tone}</td>
                  <td className="px-4 py-4 align-top sm:px-6">{row.goal}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ArticleSection>

      <ArticleSection id="messages" title="Three messages to copy">
        <p>
          <strong>Example job:</strong> Rivera Painting Co. painted the interior of Maria
          Lopez&apos;s home for $1,850. Maria paid a $600 deposit up front, so invoice 1042 is for
          the $1,250 balance, due Nov 20, 2026. (Not sure how to show that? Read{' '}
          <Link href="/blog/how-to-show-a-deposit-on-an-invoice" className={articleLinkClass}>
            how to show a deposit on an invoice
          </Link>
          .) Swap in your own names, numbers and dates.
        </p>
        <div className="space-y-4">
          {messagesEn.map((message) => (
            <MessageCard key={message.tone} tone={message.tone} text={message.text} lang="en" />
          ))}
        </div>
        <p>
          Send the friendly one as a text or email. If the firm one gets no answer in a few days,
          call before you send the final notice; a short phone call can clear up a question a text
          did not.
        </p>
      </ArticleSection>

      <ArticleSection id="spanish" title="The same messages in Spanish">
        <p>
          If your client is more comfortable in Spanish, send the reminder in Spanish. These are the
          same three messages, written the way PaidQuick writes them when you pick Espa&ntilde;ol:
        </p>
        <div className="space-y-4">
          {messagesEs.map((message) => (
            <MessageCard key={message.tone} tone={message.tone} text={message.text} lang="es" />
          ))}
        </div>
      </ArticleSection>

      <ArticleSection id="free" title="Make one free in PaidQuick">
        <p>
          You do not have to type these by hand. On the{' '}
          <Link href={ctaHref} className={articleLinkClass}>
            free invoice page
          </Link>
          , no account needed:
        </p>
        <ol className="list-decimal space-y-3 pl-6 marker:font-semibold marker:text-primary">
          <li>
            Fill in the invoice: your business name, the client&apos;s name, the invoice number, the
            job and the <strong>due date</strong>.
          </li>
          <li>
            Below the invoice, open{' '}
            <strong>&quot;Customer hasn&apos;t paid? Copy a polite reminder (free)&quot;</strong>.
          </li>
          <li>
            Pick a tone: <strong>Friendly</strong>, <strong>Firm</strong> or{' '}
            <strong>Final notice</strong>. The message fills in the name, invoice number, amount and
            dates for you.
          </li>
          <li>
            Choose <strong>English</strong> or <strong>Espa&ntilde;ol</strong> for the message, and
            edit the text if you like.
          </li>
          <li>
            Tap <strong>Copy message</strong>, or send it straight from your phone with{' '}
            <strong>Text</strong>, <strong>WhatsApp</strong> or <strong>Email</strong>.
          </li>
        </ol>
        <p>
          You send it yourself, from your own phone or email. PaidQuick does not send free reminders
          automatically, and it never collects or holds the client&apos;s payment; they pay you
          directly with the options on your invoice.
        </p>
      </ArticleSection>

      <ArticleSection id="pro" title="Automatic reminders with Pro">
        <p>
          If you are tired of remembering who owes you,{' '}
          <Link href="/pro" className={articleLinkClass}>
            PaidQuick Pro
          </Link>{' '}
          ($5 a month or $39 a year, 7-day free trial, no card needed) can email reminders for
          invoices you send through PaidQuick on a schedule: 3 days before the due date, on the due
          date, and 3, 7 and 14 days after. You can turn each one on or off.
        </p>
        <p>
          Pro also gives the client a hosted invoice link with your payment options, lets them tell
          you &quot;I&apos;ve paid&quot;, and shows everything outstanding on a Money Owed
          dashboard. Nothing is marked paid until you check your account and confirm it.
        </p>
      </ArticleSection>

      <ArticleSection id="still-unpaid" title="Still not paid?">
        <p>
          If the final notice date passes, move from reminders to a plan: call the client, offer a
          written payment plan, then send a final demand letter. Our free{' '}
          <Link href="/help/customer-not-paying" className={articleLinkClass}>
            customer not paying guide
          </Link>{' '}
          walks through those steps with letter templates (in Spanish:{' '}
          <Link href="/es/cliente-no-paga" className={articleLinkClass}>
            cliente no paga
          </Link>
          ).
        </p>
        <ArticleList
          items={[
            'Keep copies of the invoice, every reminder and any replies.',
            'Stay polite and stick to facts: dates, amounts, what was agreed.',
            'Do not threaten jail, post about the client online, or contact their employer or family.',
          ]}
        />
        <p>
          This is general information, not legal advice. Talk to a licensed attorney in your state
          before filing a lien or taking legal action.
        </p>
      </ArticleSection>

      <ArticleSection id="faq" title="FAQ">
        {faqs.map((faq) => (
          <div key={faq.question}>
            <h3 className="font-display text-xl leading-snug tracking-tight sm:text-2xl">
              {faq.question}
            </h3>
            <p className="mt-2">{faq.answer}</p>
          </div>
        ))}
      </ArticleSection>
    </ArticleShell>
  );
}
