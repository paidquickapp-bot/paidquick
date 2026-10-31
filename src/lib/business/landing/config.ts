// @polsia:user-owned — onboarding edits this composition. See docs/landing.md.
import { siteName } from '@/lib/brand';
import { PRO_TRIAL_TERMS } from '@/lib/business/pro';
import type { DemoVideo, DemoVideoFrame, LandingConfig } from './types';

const invoiceCapture = '/landing/paidquick-invoice-hero-crop.png';
const _hostedInvoiceCapture = '/landing/paidquick-hosted-invoice-pay-now-crop.png';
const hostedInvoicePhoneCapture = '/landing/paidquick-hosted-invoice-phone-crop.png';
const dashboardCapture = '/landing/paidquick-dashboard-crop.png';
const estimateWorkspaceCapture = '/landing/paidquick-estimate-workspace-sent-clean.png';
const estimateReviewCapture = '/landing/paidquick-estimate-review-clean-final.png';
const estimateHostedInvoiceCapture = '/landing/paidquick-estimate-hosted-invoice.png';
const budgetIncomeCapture = '/landing/paidquick-budget-income.png';
const budgetBillCapture = '/landing/paidquick-budget-bill.png';
const budgetTotalsCapture = '/landing/paidquick-budget-totals-final.png';

const invoiceFrames: DemoVideoFrame[] = [
  {
    id: 'invoice-create',
    src: invoiceCapture,
    alt: 'PaidQuick invoice editor with the finished invoice preview visible',
    caption: 'Create the invoice and send the finished PDF or hosted link.',
  },
  {
    id: 'invoice-send',
    src: dashboardCapture,
    alt: 'PaidQuick workspace with the invoice and Pay Now destinations visible',
    caption: 'Keep the sent invoice and payment destinations in one workspace.',
  },
  {
    id: 'invoice-cash-app',
    src: hostedInvoicePhoneCapture,
    alt: 'PaidQuick hosted invoice with Cash App among the Pay Now destinations',
    caption: 'Your client opens the invoice and taps Pay with Cash App.',
  },
];

const estimateFrames: DemoVideoFrame[] = [
  {
    id: 'estimate-send',
    src: estimateWorkspaceCapture,
    alt: 'PaidQuick Estimates workspace showing a sent EST-DEMO-850 estimate for Sample Client totaling $850.00',
    caption: 'Genuine capture on file: send the separate Website design sample — $850.00.',
  },
  {
    id: 'estimate-approve',
    src: estimateReviewCapture,
    alt: 'PaidQuick client-facing estimate approval page for Sample Client with the Approve estimate button visible',
    caption: 'Genuine capture on file: the client reviews and approves the separate sample.',
  },
  {
    id: 'estimate-convert',
    src: estimateHostedInvoiceCapture,
    alt: 'PaidQuick hosted invoice created from the accepted Sample Client estimate for Website design totaling $850.00',
    caption: 'Genuine capture on file: the accepted separate sample becomes a hosted invoice.',
  },
];

const budgetFrames: DemoVideoFrame[] = [
  {
    id: 'budget-income',
    src: budgetIncomeCapture,
    alt: 'PaidQuick Budget Planner with Client project entered as $1,500 income',
    caption: 'Add income: Client project — $1,500.',
  },
  {
    id: 'budget-bill',
    src: budgetBillCapture,
    alt: 'PaidQuick Budget Planner with Client project saved and Rent entered as a $500 bill',
    caption: 'Add a bill: Rent — $500.',
  },
  {
    id: 'budget-totals',
    src: budgetTotalsCapture,
    alt: 'PaidQuick Budget Planner totals showing Money in $1,500, Bills out $500, and Left this month $1,000',
    caption: 'See Money in, Bills out, and Left this month at a glance.',
  },
];

const demoVideos: DemoVideo[] = [
  {
    id: 'invoice-cash-app',
    title: 'Create an invoice and get paid',
    description:
      'Create and send an invoice, then show the client opening it and choosing the Cash App payment destination.',
    accessibleLabel: 'PaidQuick invoice creation and Cash App payment walkthrough',
    poster: invoiceCapture,
    sequence: invoiceFrames,
    durationSeconds: 24,
    durationLabel: 'Interactive sequence',
  },
  {
    id: 'estimate-to-invoice',
    title: 'Existing estimate capture',
    description:
      'These genuine PaidQuick captures show a separate $850 sample. The approved $1,000 painting capture is unavailable, so this is not a substitute for it.',
    accessibleLabel: 'PaidQuick estimate approval and invoice conversion walkthrough',
    poster: estimateWorkspaceCapture,
    sequence: estimateFrames,
    durationSeconds: 24,
    durationLabel: 'Interactive sequence',
  },
  {
    id: 'budget-remains',
    title: 'See what remains in your budget',
    description:
      'Add income and expenses in Budget Planner and see the amount remaining at a glance.',
    accessibleLabel: 'PaidQuick budget planner income, expenses, and remaining balance walkthrough',
    poster: dashboardCapture,
    sequence: budgetFrames,
    durationSeconds: 24,
    durationLabel: 'Interactive sequence',
  },
];

const walkthroughVideo: DemoVideo = {
  id: 'paidquick-walkthrough',
  title: 'Available PaidQuick captures',
  description:
    'A concise walkthrough of the genuine product captures currently on file. The approved $1,000 painting workflow capture is not included because it is unavailable.',
  accessibleLabel: 'PaidQuick product walkthrough video',
  poster: invoiceCapture,
  sequence: [...invoiceFrames, ...estimateFrames, ...budgetFrames],
  durationSeconds: 60,
  durationLabel: '60 sec',
};

export const landingConfig: LandingConfig = {
  id: 'home',
  theme: {
    typography: {
      display:
        'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      body: 'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    },
    radius: 'soft',
    colors: { primary: '#c94b32', accent: '#eef1f3', background: '#f8fafb', text: '#17212b' },
  },
  navbar: { variant: 'classic' },
  brand: {
    name: siteName,
    monogram: 'P',
    tagline: 'Let clients pay through the provider you already use.',
  },
  navigation: [
    { label: 'Features', sectionId: 'features' },
    { label: 'How it works', sectionId: 'how-it-works' },
    { label: 'Demo', sectionId: 'demo' },
    { label: 'Pricing', sectionId: 'pricing' },
    { label: 'FAQ', sectionId: 'faq' },
  ],
  primaryAction: { label: 'Make a free invoice', href: '/invoice' },
  walkthroughVideo,
  footer: {
    description:
      'Freelancer-owned Pay Now destinations for Pro, plus a free no-signup invoice generator.',
    links: [
      { label: 'Make a free invoice', href: '/invoice' },
      { label: 'Blog', href: '/blog' },
      { label: 'Invoice guide', href: '/blog/how-to-create-an-invoice' },
      { label: 'Plan your month', href: '/budget' },
      { label: 'Pricing', href: '#pricing' },
      { label: 'Contact', href: '/contact' },
      { label: 'PaidQuick Pro', href: '/pro' },
      { label: 'Create an account', href: '/signup' },
      { label: 'Sign in', href: '/login' },
      { label: 'Privacy Policy', href: '/privacy' },
      { label: 'Terms of Service', href: '/terms' },
    ],
    copyright: `© ${siteName}. All rights reserved.`,
  },
  sections: [
    {
      id: 'hero',
      enabled: true,
      type: 'hero',
      variant: 'split',
      presentation: 'invoice-preview',
      composition: { width: 'wide', spacing: 'compact', tone: 'surface', display: 'large' },
      title: 'Stop Chasing Payments. Start Getting Paid.',
      description:
        'Create professional estimates, collect deposits, send invoices, and track what customers owe, all in one place.',
      primaryAction: { label: 'Make a free invoice — no signup', href: '/invoice' },
      secondaryAction: { label: 'Start my 7-day free trial', href: '/signup?plan=monthly' },
      walkthroughAction: { label: 'Watch how it works (60 sec)', href: '#demo' },
      note: 'Unlimited free invoices with an instant PDF download. No signup needed.',
      trustItems: [
        'No signup needed to start',
        'Instant free PDF download',
        '7 days free, no card needed, then $5/month or $39/year if you choose to continue',
        'Your provider, your funds',
      ],
      media: {
        kind: 'product',
        src: '/landing/paidquick-hosted-invoice-hero.svg',
        alt: 'PaidQuick hosted invoice from Sample Studio to Sample Client for Website design totaling $850, with Cash App, Venmo, and PayPal payment buttons',
        caption: 'A client-ready hosted invoice with clear payment choices.',
        framing: { fit: 'contain' },
      },
    },
    {
      id: 'sound-familiar',
      enabled: true,
      type: 'features',
      variant: 'grid',
      composition: { width: 'wide', spacing: 'compact' },
      heading: 'Sound familiar?',
      items: [
        {
          title: 'Still waiting to get paid?',
          description: 'One-tap Pay button on every Pro invoice',
          icon: 'clock',
        },
        {
          title: 'Clients ignore your texts?',
          description: 'Professional invoice with a clear due date (Net 7/15/30)',
          icon: 'layers',
        },
        {
          title: 'Tired of reminding people?',
          description: 'Reminders and a Money Owed dashboard',
          icon: 'arrow',
        },
        {
          title: 'Apps taking a cut?',
          description:
            'Pro is 7 days free, no card needed, then $5/month or $39/year if you choose to continue; PaidQuick never processes or holds payments',
          icon: 'shield',
        },
        {
          title: 'Lost track of who owes you?',
          description: 'Money Owed dashboard showing outstanding and overdue invoices',
          icon: 'globe',
        },
      ],
    },
    {
      id: 'pay-now',
      enabled: true,
      type: 'pay-now',
      variant: 'framed',
      composition: { width: 'wide', spacing: 'compact', tone: 'surface' },
      heading: 'Your client taps Pay. You get paid directly.',
      description:
        'Give clients one client-ready invoice with the payment option or instructions you configure. The genuine product captures below show the provider handoff without recreating an invoice.',
      desktopMedia: {
        src: invoiceCapture,
        alt: 'PaidQuick invoice capture used as the hosted-invoice demo poster',
        caption: 'Hosted invoice payment options in one place.',
        framing: { fit: 'contain' },
      },
      phoneMedia: {
        src: dashboardCapture,
        alt: 'PaidQuick dashboard capture used as the budget demo poster',
        framing: { fit: 'contain', position: { x: 50, y: 0 } },
      },
      disclaimer:
        'Customer payments are processed by the selected payment provider, not by PaidQuick. PaidQuick does not hold or process those customer funds.',
      action: { label: 'View genuine product captures', href: '#demo' },
      videos: demoVideos,
    },
    {
      id: 'features',
      enabled: true,
      type: 'features',
      variant: 'grid',
      composition: { width: 'wide', spacing: 'compact' },
      heading: 'Invoice simply. Give clients a clear way to pay.',
      description:
        'No signup needed. Make unlimited free invoices, download the PDF instantly, and use the budget planner.',
      items: [
        {
          title: 'Professional PDF invoices',
          description:
            'Add your business and client details, line items, tax, and due dates, then download a professional PDF instantly. No signup or email needed.',
          icon: 'layers',
        },
        {
          title: 'Hosted invoice links',
          description:
            'Pro freelancers can publish an invoice link that carries their saved Pay Now destinations and instructions.',
          icon: 'arrow',
        },
        {
          title: 'Pay Now through your provider',
          description:
            'Show the provider link or instructions you already use. PayPal.Me can request the outstanding USD amount; other destinations open unchanged or show instructions.',
          icon: 'globe',
        },
        {
          title: 'Recurring retainer schedules',
          description:
            'Schedule weekly, monthly, or custom hosted invoices for repeat work. Each invoice uses the payment choices currently saved in your Pro account.',
          icon: 'clock',
        },
        {
          title: 'Online estimates',
          description:
            'Send a secure estimate link, let your client approve it with an optional deposit paid straight to your Cash App, Venmo, PayPal or Zelle, and convert accepted work into a hosted invoice in one click.',
          icon: 'sparkles',
        },
        {
          title: 'I’ve paid, then confirmation',
          description:
            'Clients can report which destination they used. The invoice stays Payment reported until you confirm it.',
          icon: 'shield',
        },
      ],
    },
    {
      id: 'how-it-works',
      enabled: true,
      type: 'steps',
      variant: 'timeline',
      composition: { width: 'wide', spacing: 'compact' },
      heading: 'How it works',
      description: 'Keep the next step simple for you and your client.',
      items: [
        {
          title: 'Create an estimate',
          description:
            'Add the scope, line items and price, and set a deposit if you want one up front.',
        },
        {
          title: 'Send it to your client',
          description:
            'Your client gets a secure link they can open on any phone. No app or account needed.',
        },
        {
          title: 'Approve & pay the deposit',
          description:
            'Your client approves in one tap and pays the deposit straight to your Cash App, Venmo, PayPal or Zelle.',
        },
        {
          title: 'Do the work',
          description: 'The job is marked approved, so you start knowing exactly what was agreed.',
        },
        {
          title: 'Turn it into an invoice',
          description:
            'Convert the estimate in one click. The deposit is already credited, so the invoice shows only the balance due.',
        },
        {
          title: 'Track the balance until paid',
          description:
            "Your client reports the payment, you confirm it when it lands, and the Money Owed dashboard shows what's still outstanding.",
        },
      ],
    },
    {
      id: 'demo',
      enabled: true,
      type: 'features',
      variant: 'tabs',
      composition: { width: 'wide', spacing: 'compact' },
      heading: 'See it in action',
      description:
        'The approved $1,000 painting estimate → $250 deposit → $750 remaining invoice capture is not available in this build, so no substitute UI is shown. The controls below use only genuine PaidQuick captures currently on file.',
      videos: demoVideos,
      items: [
        {
          title: 'Create and send',
          description:
            'Create an invoice, send it to the client, and open the Cash App payment destination from the hosted invoice.',
          icon: 'arrow',
          media: {
            src: invoiceCapture,
            alt: 'PaidQuick invoice generator with the finished invoice preview visible',
            caption: 'Invoice editor and finished invoice preview.',
            framing: { fit: 'contain' },
          },
        },
        {
          title: 'Approve and convert',
          description:
            'Send an estimate, capture client approval, and convert the accepted estimate into an invoice.',
          icon: 'sparkles',
          media: {
            src: invoiceCapture,
            alt: 'PaidQuick document preview used in the estimate-to-invoice workflow',
            caption: 'Client-ready document preview.',
            framing: { fit: 'contain' },
          },
        },
        {
          title: 'See what remains',
          description: 'Add income and expenses in Budget Planner and see the amount remaining.',
          icon: 'clock',
          media: {
            src: dashboardCapture,
            alt: 'PaidQuick workspace dashboard capture used in the budget planner workflow',
            caption: 'PaidQuick workspace overview.',
            framing: { fit: 'contain' },
          },
        },
      ],
    },
    {
      id: 'pricing',
      enabled: true,
      type: 'pricing',
      variant: 'cards',
      composition: { width: 'wide', spacing: 'compact' },
      heading: 'Start free. Add staying power when you need it.',
      description: 'No pressure to outgrow the simple tools that got you started.',
      plans: [
        {
          name: 'Free',
          description: 'Unlimited invoices with an instant PDF download. No signup.',
          price: '$0',
          period: 'forever',
          features: [
            'No-signup invoice generator',
            'Classic invoice template',
            'Monthly budget planner',
            'Instant PDF download; add your Venmo, Cash App, PayPal or Zelle details',
          ],
          action: { label: 'Make a free invoice', href: '/invoice' },
        },
        {
          name: 'Pro',
          description:
            'The upgrade path for estimates, deposit workflows, invoice management, and payment tracking.',
          price: '$5/month',
          period: PRO_TRIAL_TERMS,
          features: [
            'Estimates with client approval and optional deposit workflows',
            'Invoice management with hosted links, reminders, and recurring invoices',
            'Payment tracking with Pay Now destinations and I’ve paid reports',
            'No additional PaidQuick fee on client payments; provider fees follow provider terms',
          ],
          action: { label: 'Start 7-day free trial', href: '/pro?plan=monthly' },
          featured: true,
          billing: {
            defaultInterval: 'monthly',
            monthly: {
              price: '$5',
              period: '/month · cancel anytime',
              action: {
                label: 'Start 7-day free trial, no card needed',
                href: '/pro?plan=monthly',
              },
            },
            annual: {
              price: '$39',
              period: '/year · paid once, no auto-renew',
              action: { label: 'Start 7-day free trial, no card needed', href: '/pro?plan=annual' },
            },
            savings: 'Save 35% vs monthly ($60 vs $39).',
          },
        },
      ],
    },
    {
      id: 'faq',
      enabled: true,
      type: 'faq',
      variant: 'accordion',
      composition: { width: 'narrow', spacing: 'compact' },
      heading: 'Good questions before you start.',
      items: [
        {
          question: 'Do I need an account or email to make a free invoice?',
          answer:
            'No. The free invoice maker needs no account and no email. Make as many invoices as you like and download each PDF instantly. If you want a copy in your inbox, you can optionally email one to yourself.',
        },
        {
          question: 'Is the free invoice PDF downloaded directly?',
          answer:
            'Yes. Tap Download PDF and the file downloads right away. Free invoices are unlimited and include a small “Made with PaidQuick” footer.',
        },
        {
          question: 'What is included in Free, and when should I upgrade to Pro?',
          answer:
            'Free includes unlimited invoices with an instant PDF download. Pro is the upgrade path for estimates, optional deposit workflows, invoice management, and payment tracking, including hosted invoice links, Pay Now destinations, reminders, and I’ve paid reports.',
        },
        {
          question: 'How long is the Pro trial, and what happens after it?',
          answer:
            'PaidQuick Pro is 7 days free, no card needed. After 7 days, Pro pauses until you choose $5/month, or $39/year paid once (save 35%, no auto-renew). Your account data stays saved and Free features continue. PaidQuick never processes or holds payments; clients pay through your own Venmo, Cash App, PayPal, or Zelle account.',
        },
        {
          question: 'How do I cancel Pro?',
          answer:
            'Sign in to your PaidQuick account and open the hosted Manage billing portal to manage or cancel a paid subscription.',
        },
        {
          question: 'Which payment methods or destinations can Pro use?',
          answer:
            'Pro connects invoice payment options to your own Venmo, Cash App, PayPal, or Zelle account. PaidQuick never processes or holds payments; each provider handles its own fees and terms.',
        },
        {
          question: 'Does PaidQuick charge payment fees, and who processes the payment?',
          answer:
            'PaidQuick charges only the Pro subscription you choose and never processes or holds payments from your clients. Clients pay through your own Venmo, Cash App, PayPal, or Zelle account, and those providers handle their own fees and terms.',
        },
        {
          question: 'How can I contact PaidQuick support?',
          answer:
            'Use the Contact page to send a question to PaidQuick support. The existing Contact link below this FAQ is the support destination.',
        },
      ],
    },
    {
      id: 'contact',
      enabled: true,
      type: 'cta',
      variant: 'minimal',
      composition: { width: 'wide', spacing: 'compact', tone: 'inverse' },
      heading: 'Move from a client yes to an invoice without retyping the work.',
      description:
        'Start PaidQuick Pro with 7 days free, no card needed, then choose $5/month or $39/year (paid once) if you want to continue. Pro features pause at day 7 until you choose a plan.',
      action: { label: 'Start PaidQuick Pro', href: '/pro' },
      secondaryAction: { label: 'Still have questions? Contact us', href: '/contact' },
    },
  ],
};
