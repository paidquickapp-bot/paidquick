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

const articleTitle = 'How Much to Charge for Lawn Mowing (and How to Invoice It)';
const articleDescription =
  'Work out a lawn mowing price from your own costs and time, set a minimum per stop, decide per-cut or monthly billing, and send an invoice customers pay quickly.';
const articlePath = '/blog/how-much-to-charge-for-lawn-mowing';

export const metadata: Metadata = seoMetadata({
  title: articleTitle,
  description: articleDescription,
  path: articlePath,
  type: 'article',
});

const contents = [
  { label: 'Start with what an hour costs you', id: 'cost-per-hour' },
  { label: 'Price the yard, not the grass', id: 'price-the-yard' },
  { label: 'Set a minimum per stop', id: 'minimum' },
  { label: 'What typical prices look like', id: 'typical-ranges' },
  { label: 'Per cut or per month?', id: 'per-cut-or-monthly' },
  { label: 'How to invoice a mow', id: 'invoice-it' },
];

export default function LawnMowingPricingPage() {
  return (
    <ArticleShell
      eyebrow="PaidQuick lawn care guide"
      title={articleTitle}
      description={articleDescription}
      path={articlePath}
      dek="A simple way to land on a price you can defend, and an invoice your customers can pay in under a minute."
      lead={
        <>
          <p>
            There is no single right price for mowing a lawn. The number that works for you depends
            on what your truck, mower, fuel and time cost, how big and how complicated the yards on
            your route are, and what people in your area are used to paying.
          </p>
          <p>
            What you can do is build your price from the bottom up, check it against what is normal
            near you, and then put it on an invoice that leaves no room for questions.
          </p>
        </>
      }
      contents={contents}
      ctaTitle="Turn today's route into invoices"
      ctaBody="List the visits, add your Venmo, Cash App or Zelle, and download the PDF from your phone before the next yard."
    >
      <ArticleSection id="cost-per-hour" title="Start with what an hour costs you">
        <p>
          Before you look at anyone else's prices, figure out what it costs you to run for an hour.
          Add up, as best you can, what you spend in a typical month on:
        </p>
        <ArticleList
          items={[
            'Fuel for the truck and the equipment',
            'Mower, trimmer and blower maintenance, blades and line',
            'Truck payment or wear, insurance, phone, and any software you pay for',
            'Saving toward replacing equipment, because it will wear out',
            'Taxes you will owe on what you earn',
          ]}
        />
        <p>
          Divide that by the hours you actually work, including driving between yards. Then add what
          you want to pay yourself per hour. That is your target hourly rate: the number every yard
          needs to hit on average.
        </p>
      </ArticleSection>

      <ArticleSection id="price-the-yard" title="Price the yard, not the grass">
        <p>
          Customers think in yards, not hours, so convert your hourly rate into a price per visit.
          Time a few typical yards on your route from the moment you park to the moment you pull
          away: mowing, edging, trimming and blowing off the hard surfaces.
        </p>
        <p>
          <strong>A worked example with made-up numbers:</strong> if your target is $60 an hour and
          a yard takes 35 minutes start to finish, the visit needs to bring in about $35. If the
          next yard is twice the size but flat and open, it might only take 45 minutes. Price the
          time, not the square footage.
        </p>
        <p>Things that add time and should add to the price:</p>
        <ArticleList
          items={[
            'Slopes, ditches and wet low spots',
            'Lots of beds, trees or fences to trim around',
            'Gates, tight side yards or a backyard you can only reach with a push mower',
            'Overgrown grass on the first cut, or after a missed week',
            'Bagging clippings or hauling them away',
          ]}
        />
      </ArticleSection>

      <ArticleSection id="minimum" title="Set a minimum per stop">
        <p>
          Every stop costs you something before the mower even starts: driving there, unloading,
          loading back up. A tiny yard can take ten minutes to mow and still eat half an hour of
          your day. A minimum charge per visit protects you from losing money on small lots.
        </p>
        <p>
          Set it from your own numbers: the time a stop really takes door to door, times your hourly
          rate. Tell new customers the minimum when you quote, not on the invoice.
        </p>
      </ArticleSection>

      <ArticleSection id="typical-ranges" title="What typical prices look like">
        <p>
          Once you have your own number, sanity-check it. For a regular-sized suburban yard, solo
          operators commonly charge somewhere in the range of roughly $30 to $70 per mow, and larger
          lots, acreage or yards with a lot of trimming go well above that. Treat that as a loose
          rule of thumb, not data: prices vary a lot by city, neighborhood, season and the kind of
          customers you serve.
        </p>
        <p>The best way to know your local market:</p>
        <ArticleList
          items={[
            'Look at what other lawn services near you post on their websites or social pages',
            'Ask new customers what they paid their last service, and listen to why they left',
            'Watch your close rate: if almost every quote is accepted, you are probably cheap',
          ]}
        />
        <p>
          Do not set your price only by undercutting the next guy. If your costs say a yard is worth
          $45 to you, a $30 price just means you work harder to lose money.
        </p>
      </ArticleSection>

      <ArticleSection id="per-cut-or-monthly" title="Per cut or per month?">
        <p>Both work. Pick one per customer and be consistent.</p>
        <ArticleList
          items={[
            <>
              <strong>Per cut</strong> is simplest for one-time, on-call or every-so-often
              customers. You send an invoice after each visit and get paid for exactly what you did.
            </>,
            <>
              <strong>Monthly</strong> suits weekly or biweekly routes. It means fewer invoices and
              steadier income. List the visit dates on the invoice so the customer can match them to
              the days you came, and say how you handle rain-outs and skipped weeks.
            </>,
          ]}
        />
      </ArticleSection>

      <ArticleSection id="invoice-it" title="How to invoice a mow">
        <p>A lawn care invoice does not need to be long. It needs to be clear:</p>
        <ArticleList
          items={[
            'Your business name and how to reach you',
            'The customer name and the property address',
            'The visit date, or the dates covered for a monthly invoice',
            'One line for mowing, and separate lines for any extras: shrub trimming, leaf cleanup, mulch, haul-away',
            'The total, the due date, and exactly how to pay you: your Venmo or Cash App handle, or your Zelle email or phone',
          ]}
        />
        <p>
          Send it the same day. A customer who just walked past a fresh-cut lawn is the easiest
          person in the world to get paid by. For more on the payment side, read{' '}
          <Link href="/blog/get-paid-with-zelle-venmo-cash-app" className={articleLinkClass}>
            how to get paid with Zelle, Venmo or Cash App without the awkward follow-up
          </Link>
          .
        </p>
        <p>
          You can start from the{' '}
          <Link href="/invoice-template/lawn-care" className={articleLinkClass}>
            lawn care invoice template
          </Link>{' '}
          or see how PaidQuick works as a{' '}
          <Link href="/for/lawn-care" className={articleLinkClass}>
            lawn care invoice app
          </Link>
          , including recurring invoices for route customers with Pro.
        </p>
      </ArticleSection>
    </ArticleShell>
  );
}
