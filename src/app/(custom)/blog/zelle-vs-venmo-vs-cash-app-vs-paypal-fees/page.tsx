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

const articleSlug = 'zelle-vs-venmo-vs-cash-app-vs-paypal-fees';
const articleTitle = 'Zelle vs Venmo vs Cash App vs PayPal: What Each One Costs a Small Business';
const articleDescription =
  'A plain comparison of the fees small service businesses pay to receive money by Zelle, Venmo, Cash App and PayPal, with a worked example and what to put on your invoice.';
const articlePath = `/blog/${articleSlug}`;
const ctaHref = `/invoice?utm_source=blog&utm_medium=article&utm_campaign=${articleSlug}`;
const ratesCheckedOn = 'November 2026';

export const metadata: Metadata = seoMetadata({
  title: articleTitle,
  description: articleDescription,
  path: articlePath,
  type: 'article',
});

const contents = [
  { label: 'The short answer', id: 'short-answer' },
  { label: 'Fees side by side', id: 'fees' },
  { label: 'Worked example: a $250 job', id: 'example' },
  { label: 'Personal vs business accounts', id: 'personal-vs-business' },
  { label: 'What to put on your invoice', id: 'invoice' },
  { label: 'FAQ', id: 'faq' },
];

const faqs = [
  {
    question: 'Venmo vs Zelle: which has lower fees for business payments?',
    answer:
      'Zelle, in most cases. Zelle itself charges nothing to receive money (check that your bank does not charge on business accounts), while a Venmo business profile takes 1.9% + $0.10 per payment. On a $250 job that is $0 with Zelle and $4.85 with Venmo.',
  },
  {
    question: 'Zelle vs Cash App: what are the fees for a business?',
    answer:
      'Zelle charges nothing on its side; Cash App for Business takes 2.75% per payment. On a $250 job you keep $250.00 with Zelle and $243.12 with Cash App. Cash App can still be worth offering to clients who do not have a Zelle bank.',
  },
  {
    question: 'Cash App vs Venmo: which costs a business less?',
    answer:
      'Venmo, at 1.9% + $0.10 per payment for a business profile, versus 2.75% for Cash App for Business. On a $250 job that is $4.85 with Venmo and $6.88 with Cash App.',
  },
  {
    question: 'Is Zelle really free for a small business?',
    answer:
      'Zelle itself does not charge to send or receive money. Your bank sets the rules: most do not charge, but some business accounts do, and every bank sets its own daily and monthly limits. Ask your bank before you rely on it for bigger jobs.',
  },
  {
    question: 'Can I take business payments on my personal Venmo or Cash App?',
    answer:
      'Both services say personal accounts are for personal payments and point businesses to a Venmo business profile or a Cash App for Business account. Those business accounts are where the per-payment fees in this guide apply. Using a business account also keeps work money separate, which makes records and taxes easier.',
  },
  {
    question: 'Who pays the fee, me or my client?',
    answer:
      'With these services the business receiving the money pays the fee. Many owners build it into their prices. If you want to pass a fee on, tell the client before the job and check your state rules first.',
  },
  {
    question: 'Does PaidQuick charge a fee when a client pays me?',
    answer:
      'No. PaidQuick never processes or holds payments. Your client pays you directly through your own Zelle, Venmo, Cash App or PayPal account, and each provider charges its own fees under its own terms.',
  },
  {
    question: 'Which payment methods should I put on my invoice?',
    answer:
      'Two is usually enough: Zelle for clients who bank with a Zelle bank, since it costs you nothing, plus one app such as Venmo or Cash App for everyone else. More choices than that can slow a client down.',
  },
];

const feeRows = [
  {
    name: 'Zelle',
    fee: 'No Zelle fee (some banks charge their own)',
    speed: 'Usually minutes between enrolled users',
    watch: 'Limits set by your bank; payments cannot be reversed',
  },
  {
    name: 'Venmo business profile',
    fee: '1.9% + $0.10 per payment',
    speed: 'Balance; free standard bank transfer, instant costs extra',
    watch: 'Business payments belong on a business profile',
  },
  {
    name: 'Cash App for Business',
    fee: '2.75% per payment',
    speed: 'Balance; free standard deposit, instant costs extra',
    watch: 'Business payments belong on a business account',
  },
  {
    name: 'PayPal (goods and services)',
    fee: '2.99% per payment, no fixed fee',
    speed: 'Balance; free standard transfer, instant costs extra',
    watch: 'Card-paid PayPal invoices cost more (2.99% + $0.49 and up)',
  },
];

const exampleRows = [
  { name: 'Zelle', math: 'No Zelle fee', fee: '$0.00', keep: '$250.00' },
  { name: 'Venmo business profile', math: '1.9% × $250 + $0.10', fee: '$4.85', keep: '$245.15' },
  { name: 'Cash App for Business', math: '2.75% × $250', fee: '$6.88', keep: '$243.12' },
  { name: 'PayPal goods and services', math: '2.99% × $250', fee: '$7.48', keep: '$242.52' },
];

const cell = 'px-5 py-4 text-muted-foreground sm:px-6';
const nameCell = 'px-5 py-4 font-semibold text-card-foreground sm:px-6';
const headCell = 'px-5 py-3 font-semibold sm:px-6';

export default function PaymentAppFeesPage() {
  return (
    <ArticleShell
      eyebrow="PaidQuick payment guide"
      title={articleTitle}
      description={articleDescription}
      path={articlePath}
      dek="If you invoice clients and let them pay by app, the fee comes out of your side. Here is what each option costs and how to choose."
      lead={
        <>
          <p>
            <strong>Short answer:</strong> Zelle costs you nothing on its side. A Venmo business
            profile takes 1.9% + $0.10 per payment, Cash App for Business takes 2.75%, and PayPal
            goods and services takes 2.99%. On a $250 job that is $0, $4.85, $6.88 and $7.48.
          </p>
          <p>
            The cheapest option is not always the best one for every client, so this guide also
            covers speed, limits and what to put on your invoice. Rates are the providers' published
            US rates as of {ratesCheckedOn}. Fees change, so check each provider's own fee page
            before you decide.
          </p>
        </>
      }
      contents={contents}
      ctaTitle="Put your payment options on a free invoice"
      ctaBody="Add your Zelle, Venmo, Cash App or PayPal details to an invoice in about a minute and download the PDF. No signup."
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
        <ArticleList
          items={[
            <>
              <strong>Lowest cost:</strong> Zelle. No Zelle fee, money usually arrives in minutes,
              but the client needs a bank that offers Zelle, and payments cannot be pulled back.
            </>,
            <>
              <strong>Cheapest app with a business account:</strong> Venmo, at 1.9% + $0.10 per
              payment on a business profile.
            </>,
            <>
              <strong>Cash App for Business:</strong> 2.75% per payment, popular with clients who
              already use Cash App.
            </>,
            <>
              <strong>PayPal:</strong> 2.99% for goods and services payments. Familiar to most
              clients, and the most expensive of the four for a simple payment.
            </>,
          ]}
        />
      </ArticleSection>

      <ArticleSection id="fees" title="Fees side by side">
        <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
          <p className="border-b border-border px-5 py-4 text-sm font-semibold text-primary sm:px-6">
            What you pay to receive a client payment (US, published rates, {ratesCheckedOn})
          </p>
          <ul className="divide-y divide-border sm:hidden">
            {feeRows.map((row) => (
              <li key={row.name} className="space-y-1 px-5 py-4 text-base leading-7">
                <p className="font-semibold text-card-foreground">{row.name}</p>
                <p>
                  <span className="font-semibold">Fee:</span> {row.fee}
                </p>
                <p className="text-muted-foreground">{row.speed}</p>
                <p className="text-muted-foreground">{row.watch}</p>
              </li>
            ))}
          </ul>
          <div className="hidden overflow-x-auto sm:block">
            <table className="w-full min-w-[40rem] text-left text-base leading-7">
              <caption className="sr-only">
                Fees for receiving business payments by Zelle, Venmo, Cash App and PayPal
              </caption>
              <thead className="bg-secondary/55 text-sm text-muted-foreground">
                <tr>
                  <th scope="col" className={headCell}>
                    Service
                  </th>
                  <th scope="col" className={headCell}>
                    Fee you pay
                  </th>
                  <th scope="col" className={headCell}>
                    Getting the money
                  </th>
                  <th scope="col" className={headCell}>
                    Watch out for
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {feeRows.map((row) => (
                  <tr key={row.name}>
                    <td className={nameCell}>{row.name}</td>
                    <td className={cell}>{row.fee}</td>
                    <td className={cell}>{row.speed}</td>
                    <td className={cell}>{row.watch}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <p>
          Venmo, Cash App and PayPal hold the money in your app balance first. Moving it to your
          bank on the standard timeline is free; an instant transfer costs a small percentage. If
          you need the cash the same day to buy materials, count that fee too.
        </p>
      </ArticleSection>

      <ArticleSection id="example" title="Worked example: a $250 job">
        <p>
          Say you finish a $250 house cleaning or a $250 yard cleanup, send the invoice, and the
          client pays the full amount. Here is what lands in your account with each option:
        </p>
        <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
          <p className="border-b border-border px-5 py-4 text-sm font-semibold text-primary sm:px-6">
            Worked example: one $250 payment
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-base leading-7">
              <caption className="sr-only">Fee on a $250 payment by service</caption>
              <thead className="bg-secondary/55 text-sm text-muted-foreground">
                <tr>
                  <th scope="col" className={headCell}>
                    Service
                  </th>
                  <th scope="col" className={`${headCell} hidden sm:table-cell`}>
                    Math
                  </th>
                  <th scope="col" className={`${headCell} text-right`}>
                    Fee
                  </th>
                  <th scope="col" className={`${headCell} text-right`}>
                    You keep
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {exampleRows.map((row) => (
                  <tr key={row.name}>
                    <td className={nameCell}>{row.name}</td>
                    <td className={`${cell} hidden sm:table-cell`}>{row.math}</td>
                    <td className={`${cell} text-right`}>{row.fee}</td>
                    <td className={`${cell} text-right`}>{row.keep}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <p>
          A few dollars per job adds up. If you collect $3,000 a month in 20 payments of $150, the
          fees come to about $0 with Zelle, $59 with Venmo, $82.50 with Cash App and $89.70 with
          PayPal. Your own numbers will differ; the math is the same.
        </p>
      </ArticleSection>

      <ArticleSection id="personal-vs-business" title="Personal vs business accounts">
        <p>
          It is tempting to have clients send money to your personal Venmo or Cash App because it is
          free. Both services say personal accounts are for personal payments, and they offer
          business accounts for getting paid for work. PayPal does not allow personal payments
          between personal and business accounts in the US.
        </p>
        <p>A business account is worth the fee for most owners because:</p>
        <ArticleList
          items={[
            'Your work income stays separate from money from friends and family',
            'Clients see your business name, which looks more professional',
            'You avoid having a personal account limited for business use',
            'Records at tax time are much easier',
          ]}
        />
      </ArticleSection>

      <ArticleSection id="invoice" title="What to put on your invoice">
        <p>
          Whatever you choose, make paying take one minute. Put the exact details on the invoice so
          the client does not have to text you to ask:
        </p>
        <ArticleList
          items={[
            'Zelle: the email or phone number your Zelle is registered to, and the business name the client will see',
            'Venmo: your business profile @username',
            'Cash App: your $Cashtag',
            'PayPal: the email or PayPal.me link for your business account',
            'The amount, the due date and an invoice number to put in the payment note',
          ]}
        />
        <p>
          You can do all of this on a{' '}
          <Link href={ctaHref} className={articleLinkClass}>
            free PaidQuick invoice
          </Link>{' '}
          with no signup. With{' '}
          <Link href="/pro" className={articleLinkClass}>
            PaidQuick Pro
          </Link>{' '}
          ($5 a month or $39 a year, with a 7-day free trial and no card needed), each invoice gets
          one-tap Pay Now buttons for Venmo, Cash App, PayPal and Zelle, automated reminders, and an
          "I've paid" report when a client says they paid. Nothing is marked paid until you confirm
          the money arrived.
        </p>
        <p>
          For the follow-up side, read{' '}
          <Link href="/blog/get-paid-with-zelle-venmo-cash-app" className={articleLinkClass}>
            how to get paid with Zelle, Venmo or Cash App without the awkward follow-up
          </Link>
          . Cleaners can start from the{' '}
          <Link href="/invoice-template/cleaning" className={articleLinkClass}>
            cleaning invoice template
          </Link>
          .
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
