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

const articleSlug = 'how-to-show-a-deposit-on-an-invoice';
const articleTitle = 'How to Show a Deposit on an Invoice (and the Balance Still Owed)';
const articleDescription =
  'Show the full job price, the deposit the client already paid, and the balance still owed on one clear invoice, with a worked example, free and Pro steps, and mistakes to avoid.';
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
  { label: 'Worked example: a $340 cleaning', id: 'example' },
  { label: 'Step by step', id: 'steps' },
  { label: 'On a free PaidQuick invoice', id: 'free' },
  { label: 'With PaidQuick Pro', id: 'pro' },
  { label: 'Mistakes to avoid', id: 'mistakes' },
  { label: 'FAQ', id: 'faq' },
];

const faqs = [
  {
    question: 'Should the deposit have its own invoice?',
    answer:
      'Yes, in most cases. Send a short deposit invoice before the job, labeled as a deposit, so the client has something to pay and you both have a record. Then show that deposit as already paid on the final invoice for the job.',
  },
  {
    question: 'Is a deposit the same as a discount?',
    answer:
      'No. A discount lowers the price of the job. A deposit is part of the price that the client paid early. If you list a deposit as a discount, the invoice understates what the job cost and can confuse your records and any sales tax you charge.',
  },
  {
    question: 'What if the client paid the deposit in cash?',
    answer:
      'Show it the same way: the amount, the date you received it and "cash" as the method. With PaidQuick Pro you can record a cash, check, Zelle or other payment on the invoice so the balance updates.',
  },
  {
    question: 'Can I show a deposit on a free PaidQuick invoice?',
    answer:
      'Yes, as text. Free invoices do not have a deposit field and line items cannot be negative, so put the job total, the deposit received and the balance due in the payment details and notes, and bill the line at the balance. Deposit requests and payment tracking that update the balance for you are part of PaidQuick Pro.',
  },
  {
    question: 'How do I write it on a Spanish invoice?',
    answer:
      'Set the invoice language to Spanish so the invoice labels change. PaidQuick does not translate the text you type, so write your own note in Spanish, for example: "Total del trabajo: $340.00. Depósito recibido el 3 de nov. (Zelle): $100.00. Saldo pendiente: $240.00."',
  },
];

const exampleRows = [
  { label: 'Move-out deep clean, 2-bedroom apartment', amount: '$340.00', kind: 'line' },
  { label: 'Job total', amount: '$340.00', kind: 'subtotal' },
  { label: 'Deposit received Nov 3 (Zelle)', amount: '−$100.00', kind: 'line' },
  { label: 'Balance due', amount: '$240.00', kind: 'total' },
] as const;

export default function ShowDepositOnInvoicePage() {
  return (
    <ArticleShell
      eyebrow="PaidQuick payment guide"
      title={articleTitle}
      description={articleDescription}
      path={articlePath}
      dek="The client paid part of the job up front. Here is how to make the final invoice show exactly what they paid and what is left, so nobody has to do math or text you to ask."
      lead={
        <>
          <p>
            <strong>Short answer:</strong> list the full job price as usual, add a line under the
            total that says <strong>"Deposit received"</strong> with the date, payment method and
            amount, and make the last number on the invoice the <strong>balance due</strong>. For a
            $340 job with a $100 deposit, the client sees $340, minus $100 paid, $240 left to pay.
          </p>
          <p>
            Showing the full price keeps your records honest and reminds the client what the whole
            job cost. Showing the deposit separately proves you credited their money. Below is a
            worked example, the steps on a free invoice, and how PaidQuick Pro tracks it for you.
          </p>
        </>
      }
      contents={contents}
      ctaTitle="Make the final invoice now"
      ctaBody="Add the job, note the deposit you received and download a clear PDF in about a minute. Free, no signup."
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
        <p>Every final invoice that follows a deposit should answer three questions at a glance:</p>
        <ArticleList
          items={[
            <>
              <strong>What did the whole job cost?</strong> The full price, with your normal line
              items.
            </>,
            <>
              <strong>What did the client already pay?</strong> The deposit amount, the date you
              received it and how (Zelle, Venmo, Cash App, cash, check).
            </>,
            <>
              <strong>What is left?</strong> The balance due, as the biggest, last number, with the
              due date and how to pay.
            </>,
          ]}
        />
      </ArticleSection>

      <ArticleSection id="example" title="Worked example: a $340 cleaning">
        <p>
          A cleaner quotes a move-out deep clean at $340 and takes a $100 deposit to hold the date.
          The client pays the deposit by Zelle on Nov 3. After the clean, the final invoice looks
          like this:
        </p>
        <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
          <p className="border-b border-border px-5 py-4 text-sm font-semibold text-primary sm:px-6">
            Example job: final invoice after a deposit
          </p>
          <table className="w-full text-left text-base leading-7">
            <caption className="sr-only">
              Final invoice for a $340 cleaning with a $100 deposit already paid
            </caption>
            <thead className="bg-secondary/55 text-sm text-muted-foreground">
              <tr>
                <th scope="col" className="px-5 py-3 font-semibold sm:px-6">
                  Line
                </th>
                <th scope="col" className="px-5 py-3 text-right font-semibold sm:px-6">
                  Amount
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {exampleRows.map((row) => (
                <tr
                  key={row.label}
                  className={row.kind === 'total' ? 'bg-secondary/40 font-semibold' : undefined}
                >
                  <td className={`px-5 py-4 sm:px-6 ${row.kind === 'line' ? '' : 'font-semibold'}`}>
                    {row.label}
                  </td>
                  <td className="whitespace-nowrap px-5 py-4 text-right tabular-nums sm:px-6">
                    {row.amount}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          The math is simple: job total minus deposit equals balance due ($340 − $100 = $240). If
          you took more than one payment before the end, list each one on its own line with its
          date.
        </p>
      </ArticleSection>

      <ArticleSection id="steps" title="Step by step">
        <ol className="list-decimal space-y-3 pl-6 marker:font-semibold marker:text-primary">
          <li>
            <strong>Agree on the deposit in writing.</strong> Put the total price, the deposit
            amount and when the balance is due on the estimate. Not sure what to ask for? Read{' '}
            <Link href="/blog/how-to-ask-a-client-for-a-deposit" className={articleLinkClass}>
              how to ask a client for a deposit
            </Link>
            .
          </li>
          <li>
            <strong>Send a deposit invoice.</strong> Label it "Deposit" and name the job, so the
            payment is easy to match later.
          </li>
          <li>
            <strong>Wait for the money to arrive.</strong> Check your own Zelle, Venmo, Cash App or
            bank account. A screenshot of a payment screen is not a payment.
          </li>
          <li>
            <strong>Write the final invoice at the full price.</strong> Same line items as the
            estimate, plus any agreed changes.
          </li>
          <li>
            <strong>Credit the deposit.</strong> Add "Deposit received", the date, the method and
            the amount.
          </li>
          <li>
            <strong>Make the balance the number that stands out.</strong> Add the due date and your
            payment details so the client can pay in one minute.
          </li>
        </ol>
      </ArticleSection>

      <ArticleSection id="free" title="On a free PaidQuick invoice">
        <p>
          The{' '}
          <Link href={ctaHref} className={articleLinkClass}>
            free invoice
          </Link>{' '}
          has no deposit field, and line items cannot be negative, so show the deposit in words:
        </p>
        <ArticleList
          items={[
            <>
              Line item: <strong>"Move-out deep clean, balance after $100 deposit"</strong>,
              quantity 1, rate $240.
            </>,
            <>
              In <strong>Payment details and notes</strong>: "Job total: $340.00. Deposit received
              Nov 3 (Zelle): $100.00. Balance due: $240.00." Then your Zelle, Venmo or Cash App
              details.
            </>,
            <>
              Leave the <strong>Discount</strong> field empty. It prints as a discount and comes off
              before tax, and a deposit is not a discount.
            </>,
          ]}
        />
        <p>
          Download the PDF and send it however you like. Cleaners can start from the{' '}
          <Link href="/invoice-template/cleaning" className={articleLinkClass}>
            cleaning invoice template
          </Link>
          , which fills in sample line items.
        </p>
      </ArticleSection>

      <ArticleSection id="pro" title="With PaidQuick Pro">
        <p>
          <Link href="/pro" className={articleLinkClass}>
            PaidQuick Pro
          </Link>{' '}
          ($5 a month or $39 a year, 7-day free trial, no card needed) keeps track of deposits and
          balances for you, so you do not have to type the math:
        </p>
        <ArticleList
          items={[
            <>
              <strong>Start with an estimate that asks for a deposit.</strong> The client approves
              the estimate online and tells you when they have paid the deposit. Once you check your
              account and confirm it, you convert the accepted estimate into an invoice and the
              confirmed deposit comes along as a payment, so the invoice opens with the balance
              already worked out.
            </>,
            <>
              <strong>Already sent the invoice?</strong> Use <strong>Record payment</strong> on that
              invoice, enter the amount and method (cash, check, Zelle or other) and an optional
              note. The balance is recalculated, and the client's invoice link shows what has been
              paid to date and what remains.
            </>,
            <>
              <strong>Paying in parts?</strong> Request a deposit or partial payment on the invoice
              and record each installment as it comes in.
            </>,
          ]}
        />
        <p>
          PaidQuick never processes or holds the money. Clients pay you directly, and nothing is
          marked paid until you confirm it. Automated reminders for the balance are also a Pro
          feature.
        </p>
      </ArticleSection>

      <ArticleSection id="mistakes" title="Mistakes to avoid">
        <ArticleList
          items={[
            'Lowering the job price instead of crediting the deposit. The invoice should still show what the job cost.',
            'Calling the deposit a discount. It is money already paid, not money taken off.',
            'Leaving out the date and method. "Deposit received" with no date is hard to match to your bank or app later.',
            'Crediting a deposit you have not received yet. Check your own account first.',
            'Hiding the balance. The amount still owed should be the last and largest number on the page.',
            'Guessing on sales tax. If you charge it, ask your accountant or your state how it applies to deposits.',
          ]}
        />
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
