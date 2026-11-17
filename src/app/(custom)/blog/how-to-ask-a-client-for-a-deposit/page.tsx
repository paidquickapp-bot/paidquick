// @polsia:user-owned — public PaidQuick editorial article.
import type { Metadata } from 'next';
import Link from 'next/link';
import { seoMetadata } from '@/lib/seo';
import {
  ArticleList,
  ArticleSection,
  ArticleShell,
  articleLinkClass,
} from '../_components/article-shell';

const articleTitle = 'How to Ask a Client for a Deposit Before You Start';
const articleDescription =
  'When a deposit makes sense, how to decide the amount, what to say, how to put it in writing, and how to show it on the final invoice.';
const articlePath = '/blog/how-to-ask-a-client-for-a-deposit';

export const metadata: Metadata = seoMetadata({
  title: articleTitle,
  description: articleDescription,
  path: articlePath,
  type: 'article',
});

const contents = [
  { label: 'When a deposit makes sense', id: 'when' },
  { label: 'How much to ask for', id: 'how-much' },
  { label: 'What to say', id: 'what-to-say' },
  { label: 'Put it in writing', id: 'in-writing' },
  { label: 'Collect it the right way', id: 'collect' },
  { label: 'Show it on the final invoice', id: 'final-invoice' },
];

export default function DepositGuidePage() {
  return (
    <ArticleShell
      eyebrow="PaidQuick payment guide"
      title={articleTitle}
      description={articleDescription}
      path={articlePath}
      dek="Asking for money up front feels awkward until you do it the same way every time. Here is a simple way to make it routine."
      lead={
        <>
          <p>
            A deposit protects you from buying materials, blocking out days on your calendar and
            turning down other work, only to have the client cancel or disappear. It also tells you
            the client is serious.
          </p>
          <p>
            Deposits are a normal part of hiring someone for a bigger job. When you ask in a clear,
            matter-of-fact way and put it in writing, it reads as professional, not pushy.
          </p>
        </>
      }
      contents={contents}
      ctaTitle="Send the deposit invoice today"
      ctaBody="Make a deposit invoice in a minute, with your Venmo, Cash App or Zelle on it, and download the PDF. No signup."
    >
      <ArticleSection id="when" title="When a deposit makes sense">
        <p>You do not need a deposit for a $60 mow. You probably do when:</p>
        <ArticleList
          items={[
            'You have to buy materials before you start: paint, plants, mulch, lumber, fixtures',
            'The job takes more than a day, or blocks out dates you could have sold to someone else',
            'The client is new and the job is large compared to your usual work',
            'Something is custom-ordered and cannot be returned',
          ]}
        />
      </ArticleSection>

      <ArticleSection id="how-much" title="How much to ask for">
        <p>
          There is no universal number. A common approach is to make the deposit cover at least your
          up-front materials, and on longer jobs to add a share of the labor so a cancellation does
          not leave you short.
        </p>
        <p>
          Before you set a percentage, check the rules where you work. Some states limit how much a
          licensed contractor can collect before work starts on certain home improvement jobs, and
          some require specific contract wording. If you are not sure, ask your licensing board or a
          local professional.
        </p>
        <p>
          Whatever you pick, use the same rule for every client. "My deposit covers materials plus
          scheduling" is easier to say, and easier to hear, than a number you made up on the spot.
        </p>
      </ArticleSection>

      <ArticleSection id="what-to-say" title="What to say">
        <p>
          Bring it up when you give the price, not after the client says yes. Keep it short and
          explain what it is for. Some wording you can adapt:
        </p>
        <ArticleList
          items={[
            '"To get you on the schedule and order the materials, I take a deposit of [amount]. The rest is due when the job is done."',
            '"The deposit covers the paint and supplies, which I pick up before day one. It comes off your final bill."',
            '"Once the deposit comes in, I will lock in [date] for you."',
          ]}
        />
        <p>
          If a client pushes back, you can offer to split it, say half now and half on the first
          day, or to have them buy the materials directly. What you should avoid is starting a big
          job with nothing paid and nothing in writing.
        </p>
      </ArticleSection>

      <ArticleSection id="in-writing" title="Put it in writing">
        <p>Before any money moves, the client should have something written that says:</p>
        <ArticleList
          items={[
            'What work is included, and what is not',
            'The total price, the deposit amount and when the balance is due',
            'Whether the deposit is refundable, and under what conditions',
            'Roughly when you will start',
          ]}
        />
        <p>
          An estimate is the natural place for this. You can start from one of the free{' '}
          <Link href="/estimate-templates" className={articleLinkClass}>
            estimate templates
          </Link>
          . With PaidQuick Pro, the client can approve the estimate online and pay the deposit in
          the same step.
        </p>
      </ArticleSection>

      <ArticleSection id="collect" title="Collect it the right way">
        <p>
          Send a separate invoice for the deposit, labeled clearly as a deposit, with the job name
          and your payment details. Then wait until the money shows up in your own account before
          you buy materials or block the dates. A screenshot of a payment screen is not a payment.
        </p>
        <p>
          Larger deposits sent through Zelle or a payment app can run into daily or per-payment
          limits set by the client's bank or account, so confirm up front how the client will pay.
          For bigger amounts, a card payment through your own Stripe account (a PaidQuick Pro
          feature) can be easier for the client.
        </p>
      </ArticleSection>

      <ArticleSection id="final-invoice" title="Show it on the final invoice">
        <p>
          On the final invoice, show three numbers: the full job price, the{' '}
          <strong>deposit received</strong> (with the date and payment method) and the{' '}
          <strong>balance due</strong>. The client sees the full price, what they already paid and
          what is left, without doing any math.
        </p>
        <p>
          On a{' '}
          <Link href="/invoice" className={articleLinkClass}>
            free PaidQuick invoice
          </Link>
          , line items cannot be negative and there is no deposit field, so write those three
          numbers in the payment notes and bill the line at the balance. With{' '}
          <Link href="/pro" className={articleLinkClass}>
            PaidQuick Pro
          </Link>{' '}
          ($5 a month or $39 a year, 7-day free trial, no card), you record the deposit as a payment
          and the balance updates on the invoice link and PDF. For a worked example and the exact
          steps, read{' '}
          <Link href="/blog/how-to-show-a-deposit-on-an-invoice" className={articleLinkClass}>
            how to show a deposit on an invoice
          </Link>
          .
        </p>
        <p>
          For trade-specific examples, see the pages for{' '}
          <Link href="/for/painting" className={articleLinkClass}>
            painters
          </Link>
          ,{' '}
          <Link href="/for/landscaping" className={articleLinkClass}>
            landscapers
          </Link>{' '}
          and{' '}
          <Link href="/for/contractors" className={articleLinkClass}>
            contractors
          </Link>
          , or read the{' '}
          <Link href="/blog/contractor-invoice-essentials" className={articleLinkClass}>
            contractor invoice checklist
          </Link>
          .
        </p>
      </ArticleSection>
    </ArticleShell>
  );
}
