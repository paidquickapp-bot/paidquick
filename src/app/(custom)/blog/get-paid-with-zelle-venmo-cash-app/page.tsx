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

const articleTitle = 'How to Get Paid With Zelle, Venmo or Cash App Without the Awkward Follow-Up';
const articleDescription =
  'Set expectations before the job, make paying take one minute, send the invoice right away, and use a simple follow-up schedule so you never have to chase.';
const articlePath = '/blog/get-paid-with-zelle-venmo-cash-app';

export const metadata: Metadata = seoMetadata({
  title: articleTitle,
  description: articleDescription,
  path: articlePath,
  type: 'article',
});

const contents = [
  { label: 'Settle payment before the job', id: 'before-the-job' },
  { label: 'Make paying take one minute', id: 'one-minute' },
  { label: 'Send the invoice right away', id: 'send-right-away' },
  { label: 'A follow-up schedule that is not awkward', id: 'follow-up' },
  { label: 'Confirm it landed', id: 'confirm' },
  { label: 'Let reminders go out on their own', id: 'automatic' },
];

export default function PaymentFollowUpGuidePage() {
  return (
    <ArticleShell
      eyebrow="PaidQuick payment guide"
      title={articleTitle}
      description={articleDescription}
      path={articlePath}
      dek="Most late payments are not refusals. The client forgot, lost your handle, or was not sure how much. Fix those and the awkward texts mostly go away."
      lead={
        <>
          <p>
            Zelle, Venmo and Cash App are how a lot of homeowners already pay the people who work on
            their house. They are fast and familiar, but they come with no built-in bill, no due
            date and no reminder. If you do not supply those, nobody does.
          </p>
          <p>
            The fix is a little structure: agree on payment early, send a clear invoice immediately,
            and follow up on a schedule you decided in advance, so it never feels personal.
          </p>
        </>
      }
      contents={contents}
      ctaTitle="Make the invoice your customers can pay in a minute"
      ctaBody="Add your Zelle, Venmo or Cash App details once and they print on every PDF. Free, unlimited, no signup."
    >
      <ArticleSection id="before-the-job" title="Settle payment before the job">
        <p>
          The most awkward moment is asking how someone will pay after the work is done. Ask when
          you give the price instead:
        </p>
        <ArticleList
          items={[
            '"I take Zelle, Venmo or Cash App. Which is easiest for you?"',
            '"Payment is due the day I finish. I will send the invoice right after."',
          ]}
        />
        <p>
          Now the payment method and the timing are agreed, and the invoice is just a reminder of
          something the client already said yes to.
        </p>
      </ArticleSection>

      <ArticleSection id="one-minute" title="Make paying take one minute">
        <p>Every extra step is a chance for the client to put it off. On the invoice:</p>
        <ArticleList
          items={[
            'Write the exact Venmo or Cash App handle, or the exact email or phone number your Zelle is enrolled with. Double-check it.',
            'If you have a common name, add a hint the client will see in their app, like your business name or the last four digits of your phone.',
            'Put the amount due in one obvious place, with the due date next to it.',
            'Ask them to put the invoice number in the payment note, so you can match it later.',
          ]}
        />
        <p>
          A note on accounts: Venmo, Cash App and Zelle each have their own rules about using
          personal accounts for business payments, and their own fees and limits. Check the current
          terms for the account you use so a payment is not held or reversed.
        </p>
      </ArticleSection>

      <ArticleSection id="send-right-away" title="Send the invoice right away">
        <p>
          The best time to send the invoice is while you are still on site, or within the hour. The
          work is fresh, the client is happy, and their phone is in their hand. Every day you wait
          makes the payment less urgent for them.
        </p>
        <p>
          Text it if that is how you talk with the client, email it if that is how they run their
          home or business. A PDF works with both.
        </p>
      </ArticleSection>

      <ArticleSection id="follow-up" title="A follow-up schedule that is not awkward">
        <p>
          Follow-ups feel awkward when you decide each one on the spot. Decide once, then do the
          same thing for every client. A simple schedule:
        </p>
        <ArticleList
          items={[
            <>
              <strong>On the due date:</strong> "Hi [name], just a reminder that invoice [number]
              for [amount] is due today. My Zelle is [email/phone]. Thanks!"
            </>,
            <>
              <strong>A few days late:</strong> "Hi [name], checking in on invoice [number] for
              [amount]. Let me know if you need me to resend it."
            </>,
            <>
              <strong>A week or more late:</strong> call instead of texting. A quick, friendly
              conversation usually settles it faster than another message.
            </>,
          ]}
        />
        <p>
          Keep the tone neutral and always include the amount, the invoice number and how to pay.
          The goal is to make paying easier than ignoring you.
        </p>
      </ArticleSection>

      <ArticleSection id="confirm" title="Confirm it landed">
        <p>
          Before you mark an invoice paid, open your own Zelle, Venmo or Cash App account and find
          the payment. Match the sender, amount and note to the invoice. Do not rely on a screenshot
          or a "sent it!" message, and be wary of anyone who overpays and asks you to send the
          difference back.
        </p>
        <p>
          For more on setting up the payment details themselves, see{' '}
          <Link
            href="/blog/get-clients-to-pay-with-venmo-cash-app-or-zelle"
            className={articleLinkClass}
          >
            how to get clients to pay you with Venmo, Cash App or Zelle
          </Link>
          .
        </p>
      </ArticleSection>

      <ArticleSection id="automatic" title="Let reminders go out on their own">
        <p>
          If you would rather not send follow-ups yourself at all, PaidQuick Pro can send automatic
          payment reminders from an online invoice link. The client gets tap-to-pay buttons for the
          apps you accept, and you can see who has paid.
        </p>
        <p>
          See how it fits your trade:{' '}
          <Link href="/for/cleaning" className={articleLinkClass}>
            cleaning
          </Link>
          ,{' '}
          <Link href="/for/lawn-care" className={articleLinkClass}>
            lawn care
          </Link>
          ,{' '}
          <Link href="/for/pressure-washing" className={articleLinkClass}>
            pressure washing
          </Link>{' '}
          or{' '}
          <Link href="/for/handyman" className={articleLinkClass}>
            handyman
          </Link>
          .
        </p>
      </ArticleSection>
    </ArticleShell>
  );
}
