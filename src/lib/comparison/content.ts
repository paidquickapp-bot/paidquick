// @polsia:user-owned — sourced comparison content for /compare and /compare/invoice-fly.
//
// Competitor figures come only from the cited pages below. When a fact is not
// stated in a cited source, say "Not listed" rather than guessing.

import type { ComparisonContent } from '@/modules/comparison-page/types';

export const PRICES_CHECKED = 'Oct 30, 2026';

export const NOT_LISTED = 'Not listed';

export interface ComparisonSource {
  label: string;
  href: string;
}

const paidQuickSources: ComparisonSource[] = [
  { label: 'PaidQuick Pro plans and features', href: '/pro' },
  { label: 'PaidQuick free invoice generator', href: '/invoice' },
];

export const topAppsSources: ComparisonSource[] = [
  { label: 'Invoice Fly pricing (invoicefly.com)', href: 'https://invoicefly.com/pricing' },
  {
    label: 'Invoice Simple pricing (invoicesimple.com)',
    href: 'https://www.invoicesimple.com/pricing',
  },
  {
    label: 'Invoice2go pricing (PricingSaaS, captured Jun 2026)',
    href: 'https://pricingsaas.com/companies/invoice2go',
  },
  {
    label: 'Joist pricing (OneCrew review, Jul 2026)',
    href: 'https://www.getonecrew.com/post/joist-pricing',
  },
  {
    label: 'Square Invoices review (Wise, 2023)',
    href: 'https://wise.com/us/blog/square-invoices-review',
  },
  { label: 'Square Invoices features (squareup.com)', href: 'https://squareup.com/invoices' },
  {
    label: 'Invoice Fly product page and automatic reminders',
    href: 'https://invoicefly.com/product/invoice-app/',
  },
  {
    label: 'Invoice Fly estimate features, including deposit requests',
    href: 'https://invoicefly.com/product/',
  },
  {
    label: 'Invoice Fly: photos on estimates (estimate templates page)',
    href: 'https://invoicefly.com/free-resources/free-templates/estimate-templates/',
  },
  {
    label: 'Invoice Fly: “add images & PDFs” on invoices (vendor reply, Capterra reviews)',
    href: 'https://www.capterra.com/p/10002692/Invoice-Fly/reviews/',
  },
  {
    label: 'Invoice Simple: adding images to invoices and estimates (help center)',
    href: 'https://help.invoicesimple.com/en/articles/6964773-how-do-i-add-an-image-to-an-invoice-or-estimate',
  },
  ...paidQuickSources,
];

export const invoiceFlySources: ComparisonSource[] = [
  { label: 'Invoice Fly pricing (invoicefly.com)', href: 'https://invoicefly.com/pricing' },
  {
    label: 'Invoice Fly product page and automatic reminders',
    href: 'https://invoicefly.com/product/invoice-app/',
  },
  {
    label: 'Invoice Fly estimate and business features, including deposit requests',
    href: 'https://invoicefly.com/product/',
  },
  {
    label: 'Invoice Fly: photos on estimates (estimate templates page)',
    href: 'https://invoicefly.com/free-resources/free-templates/estimate-templates/',
  },
  {
    label: 'Invoice Fly: “add images & PDFs” on invoices (vendor reply, Capterra reviews)',
    href: 'https://www.capterra.com/p/10002692/Invoice-Fly/reviews/',
  },
  {
    label: 'Invoice Fly on the Apple App Store',
    href: 'https://apps.apple.com/us/app/invoice-maker-invoice-fly/id1606911248',
  },
  {
    label: 'Invoice Fly on Google Play',
    href: 'https://play.google.com/store/apps/details?id=io.labhouse.invoicesapp',
  },
  ...paidQuickSources,
];

const pricesDisclaimer = `Prices checked ${PRICES_CHECKED} from each company's public pricing page or a cited review; they may change. Monthly figures for yearly or weekly billing are our own math from the published price. "${NOT_LISTED}" means the cited source does not say.`;

const proCta = {
  title: 'Try PaidQuick Pro free for 7 days',
  description:
    'No card needed. After the trial, Pro is $5/month, or $39/year paid once with no auto-renew. Free invoices stay free.',
  label: 'Try Pro free for 7 days',
  href: '/signup?plan=monthly',
} as const;

/** PaidQuick versus the five most-searched invoicing apps, used on /compare. */
export function getTopAppsComparisonContent(): ComparisonContent {
  return {
    eyebrow: 'PaidQuick vs. the top 5 invoicing apps',
    title: 'Pro for $5/month. Most invoicing apps charge $7–$39.',
    intro:
      'Free invoices are unlimited, with an instant PDF and no signup. Pro is $5/month, or $39/year paid once, with a 7-day free trial and no card needed. PaidQuick never holds your money.',
    tableCaption:
      'PaidQuick compared with Invoice Fly, Invoice Simple, Invoice2go, Joist and Square Invoices',
    columns: [
      {
        id: 'paidquick',
        name: 'PaidQuick',
        description: 'Free invoices, plus Pro for $5/month.',
        badge: 'Our pick',
        featured: true,
      },
      { id: 'invoice-fly', name: 'Invoice Fly' },
      { id: 'invoice-simple', name: 'Invoice Simple' },
      { id: 'invoice2go', name: 'Invoice2go' },
      { id: 'joist', name: 'Joist' },
      { id: 'square', name: 'Square Invoices' },
    ],
    groups: [
      {
        label: 'Price',
        rows: [
          {
            label: 'Starting price per month',
            description: 'Cheapest paid plan, normalized to a month.',
            values: {
              paidquick: '$5/mo (Pro). About $3.25/mo on the $39 yearly plan.',
              'invoice-fly': 'About $39/mo on weekly billing ($8.99/week). About $8.25/mo yearly.',
              'invoice-simple': '$6.99/mo (Essentials, 3 invoices/month)',
              invoice2go: '$7.99/mo (Starter). $6.67/mo billed yearly.',
              joist: '$10/mo (Basics)',
              square: '$0 on the free plan. Plus is about $20/mo; check Square’s site.',
            },
          },
          {
            label: 'Cheapest yearly cost',
            values: {
              paidquick: '$39/year, paid once. No auto-renew.',
              'invoice-fly': '$98.99/year',
              'invoice-simple':
                '$69.99/year (Essentials, 3 invoices/month). $219.99/year for unlimited.',
              invoice2go: 'About $80/year (Starter at $6.67/mo billed yearly)',
              joist: '$100/year (Basics)',
              square: '$0 on the free plan, plus card fees on online payments',
            },
          },
          {
            label: 'Free plan?',
            values: {
              paidquick: 'Yes. Unlimited free invoices, no signup.',
              'invoice-fly': false,
              'invoice-simple': NOT_LISTED,
              invoice2go: NOT_LISTED,
              joist: false,
              square: 'Yes. Unlimited invoices.',
            },
          },
          {
            label: 'Invoice limit on cheapest plan',
            values: {
              paidquick: 'Unlimited, even on the free plan',
              'invoice-fly': 'Unlimited on paid plans',
              'invoice-simple': '3 invoices/month on Essentials',
              invoice2go: NOT_LISTED,
              joist: NOT_LISTED,
              square: 'Unlimited on the free plan',
            },
          },
          {
            label: 'Card required for trial?',
            values: {
              paidquick: 'No. 7-day Pro trial, no card needed.',
              'invoice-fly': 'Yes',
              'invoice-simple': NOT_LISTED,
              invoice2go: NOT_LISTED,
              joist: `${NOT_LISTED} (14-day trial)`,
              square: NOT_LISTED,
            },
          },
        ],
      },
      {
        label: 'Getting paid',
        rows: [
          {
            label: 'Venmo, Cash App, PayPal and Zelle on the invoice',
            description: 'How clients see the ways they can pay you.',
            values: {
              paidquick:
                'Free: printed on the PDF. Pro: tap-to-pay buttons, so clients pay in one tap.',
              'invoice-fly': 'PayPal for online payments. Venmo, Cash App and Zelle not listed.',
              'invoice-simple': NOT_LISTED,
              invoice2go: NOT_LISTED,
              joist: NOT_LISTED,
              square: NOT_LISTED,
            },
          },
          {
            label: 'Card payments',
            values: {
              paidquick: 'Pro, through your own Stripe account. Stripe’s standard fees apply.',
              'invoice-fly': 'Yes, through Stripe or PayPal. Their fees apply.',
              'invoice-simple': 'Yes, online payments on Essentials ($6.99/mo).',
              invoice2go: NOT_LISTED,
              joist: 'Yes, on Basics. Processing fees are extra.',
              square: 'Yes, about 3.3% + 30¢ per online payment.',
            },
          },
          {
            label: 'Online invoice link to text or email',
            values: {
              paidquick: 'Pro. Send it by text, WhatsApp or email.',
              'invoice-fly': NOT_LISTED,
              'invoice-simple': NOT_LISTED,
              invoice2go: NOT_LISTED,
              joist: NOT_LISTED,
              square: NOT_LISTED,
            },
          },
          {
            label: 'Automatic payment reminders',
            values: {
              paidquick: 'Pro',
              'invoice-fly': 'Yes',
              'invoice-simple': NOT_LISTED,
              invoice2go: NOT_LISTED,
              joist: NOT_LISTED,
              square: 'Yes',
            },
          },
          {
            label: 'Deposits on estimates',
            values: {
              paidquick: 'Pro',
              'invoice-fly': 'Yes, with Stripe or PayPal turned on',
              'invoice-simple': 'Premium plan only ($21.99/mo)',
              invoice2go: NOT_LISTED,
              joist: NOT_LISTED,
              square: 'Yes',
            },
          },
          {
            label: 'Job photos and attachments (permits, receipts)',
            values: {
              paidquick:
                'Pro. Take photos with your phone camera and attach PDFs, up to 10 per invoice or estimate, with captions. Shown on the invoice link and in the PDF.',
              'invoice-fly': 'Yes. Images and PDFs on invoices; photos on estimates',
              'invoice-simple': 'Photos on invoices and estimates, with descriptions',
              invoice2go: NOT_LISTED,
              joist: NOT_LISTED,
              square: NOT_LISTED,
            },
          },
          {
            label: 'See what’s paid, partly paid and overdue',
            values: {
              paidquick: 'Pro',
              'invoice-fly': NOT_LISTED,
              'invoice-simple': 'Read receipts on Essentials',
              invoice2go: NOT_LISTED,
              joist: NOT_LISTED,
              square: NOT_LISTED,
            },
          },
          {
            label: 'Spanish invoices?',
            values: {
              paidquick: 'Yes. Make the invoice in English or Spanish for your customer.',
              'invoice-fly': NOT_LISTED,
              'invoice-simple': NOT_LISTED,
              invoice2go: NOT_LISTED,
              joist: NOT_LISTED,
              square: NOT_LISTED,
            },
          },
          {
            label: 'Does the app hold your money?',
            values: {
              paidquick:
                'No. Clients pay you directly by Venmo, Cash App, PayPal, Zelle, or (on Pro) your own Stripe account.',
              'invoice-fly': NOT_LISTED,
              'invoice-simple': NOT_LISTED,
              invoice2go: NOT_LISTED,
              joist: NOT_LISTED,
              square: 'Online invoice payments run through Square, about 3.3% + 30¢ each.',
            },
          },
        ],
      },
    ],
    lastReviewed: PRICES_CHECKED,
    disclaimer: pricesDisclaimer,
    cta: proCta,
  };
}

/** PaidQuick versus Invoice Fly, used on /compare/invoice-fly. */
export function getInvoiceFlyComparisonContent(): ComparisonContent {
  return {
    eyebrow: 'PaidQuick vs. Invoice Fly',
    title: 'PaidQuick Pro is $5/month. Invoice Fly is $8.99/week.',
    intro:
      'A sourced look at published prices, free plans, trials, reminders, Spanish documents, estimate deposits, and where your payments go.',
    tableCaption: 'PaidQuick and Invoice Fly pricing and product features',
    columns: [
      {
        id: 'paidquick',
        name: 'PaidQuick',
        description: 'Free invoices, plus Pro for $5/month.',
        badge: 'Our pick',
        featured: true,
      },
      {
        id: 'invoice-fly',
        name: 'Invoice Fly',
        description: 'Invoice tools with iOS and Android apps.',
      },
    ],
    groups: [
      {
        label: 'Pricing and getting started',
        rows: [
          {
            label: 'Published prices',
            values: {
              paidquick:
                'Free plan: unlimited invoices. Pro: $5/month, or $39/year paid once with no auto-renew.',
              'invoice-fly': '$8.99/week (about $39/month) or $98.99/year (about $8.25/month).',
            },
          },
          {
            label: 'Free plan',
            values: {
              paidquick: 'Yes. Unlimited free invoices with an instant PDF download and no signup.',
              'invoice-fly': 'No free plan. Paid plans include unlimited invoices.',
            },
          },
          {
            label: 'Card required for trial',
            values: {
              paidquick: 'No. 7-day Pro trial, no card needed.',
              'invoice-fly': 'Yes, the trial requires a card.',
            },
          },
        ],
      },
      {
        label: 'Invoice workflow',
        rows: [
          {
            label: 'Automatic payment reminders',
            values: {
              paidquick: 'Pro sends automatic invoice reminders.',
              'invoice-fly': 'Invoice Fly advertises automatic invoice reminders.',
            },
          },
          {
            label: 'Spanish invoices and estimates',
            values: {
              paidquick:
                'Yes. Make the document in English or Spanish for your customer; your own descriptions stay as entered.',
              'invoice-fly': NOT_LISTED,
            },
          },
          {
            label: 'Deposits on estimates',
            values: {
              paidquick: 'Pro supports client-approved estimates with deposits.',
              'invoice-fly':
                'Invoice Fly supports estimate deposit requests when Stripe or PayPal is enabled.',
            },
          },
          {
            label: 'Job photos and attachments',
            values: {
              paidquick:
                'Pro: take photos with your phone camera, label them Before or After, add captions, and attach PDFs such as permits and receipts (up to 10 per invoice or estimate). They show on the online invoice and are added to the PDF, and an estimate’s photos carry over when it becomes an invoice.',
              'invoice-fly':
                'Invoice Fly lets you add images and PDFs at the bottom of the invoice form, and photos to estimates.',
            },
          },
          {
            label: 'Where invoice payments go',
            values: {
              paidquick:
                'Clients pay you directly by Venmo, Cash App, PayPal, Zelle, or (on Pro) your own Stripe account. PaidQuick never holds the money.',
              'invoice-fly':
                'Invoice Fly’s website describes online payment collection from invoices.',
            },
          },
          {
            label: 'Mobile apps',
            values: {
              paidquick: 'PaidQuick is a web app that works in your phone’s browser.',
              'invoice-fly': 'Invoice Fly has iOS and Android apps.',
            },
          },
        ],
      },
    ],
    lastReviewed: PRICES_CHECKED,
    disclaimer: pricesDisclaimer,
    cta: proCta,
  };
}
