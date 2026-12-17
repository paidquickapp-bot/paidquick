// PaidQuick help hub: step-by-step guides that walk a business owner from a blank
// invoice to a paid one. Section ids are linked from the app (HowToLink), keep them.

import type { Metadata } from 'next';
import Link from 'next/link';
import { seoMetadata } from '@/lib/seo';
import styles from './help-page.module.css';

export const metadata: Metadata = seoMetadata({
  title: 'PaidQuick Help: Step-by-Step Invoice Guides',
  description:
    'Step-by-step guides: make a free invoice, set up PaidQuick Pro, send an invoice link by email, text or WhatsApp, get paid, send estimates with deposits, and set reminders.',
  path: '/help',
});

interface GuideStep {
  title: string;
  body: string;
  tip?: string;
}

interface Guide {
  id: string;
  label: string;
  title: string;
  summary: string;
  time: string;
  plan: 'Free' | 'Pro';
  steps: GuideStep[];
  cta: { label: string; href: string };
}

const guides: Guide[] = [
  {
    id: 'free-invoice',
    label: 'Guide 1',
    title: 'Make a free invoice and send it',
    summary: 'No account, no email, no limit. You end with a PDF you can send to your client.',
    time: '2 minutes',
    plan: 'Free',
    steps: [
      {
        title: 'Open the invoice maker',
        body: 'Go to paidquickapp.com/invoice, or tap "Make a free invoice" on the home page. Nothing to sign up for.',
      },
      {
        title: 'Pick the invoice language',
        body: 'At the top, choose English or Español under "Invoice language". This is the language your client sees on the invoice.',
      },
      {
        title: 'Add your business and your client',
        body: 'Type your business name under "Your business", then your client’s name under "Bill to".',
      },
      {
        title: 'Add what you did',
        body: 'Under "Line items", enter a description (for example "Weekly mowing"), the quantity and the price. Tap "Add line item" for each extra job or material. The total adds itself up.',
      },
      {
        title: 'Tell your client how to pay you',
        body: 'Under "Payment info", tap Venmo, Cash App, Zelle or PayPal to add a ready-made line, then replace the placeholder with your own handle. You can also just type it, like "Venmo @yourname" or "Zelle: 904-555-0142". It appears in the "How to pay" box on the invoice.',
        tip: 'Clients pay you directly. PaidQuick never touches or holds your money.',
      },
      {
        title: 'Optional: open "More options"',
        body: 'Add your client’s email and address, your phone and address, the invoice number, issue and due dates, tax or a discount. (Deposit requests are a Pro feature.)',
      },
      {
        title: 'Check the live preview',
        body: 'The preview next to the form (below it on a phone) shows exactly what your client will get.',
      },
      {
        title: 'Download the PDF',
        body: 'Tap "Download PDF". The file saves right away. On a phone you can also tap "Share PDF" to send it straight to WhatsApp, Messages or email.',
        tip: 'If the download doesn’t start inside TikTok, Instagram or Facebook, tap the ⋯ menu and choose "Open in browser", then try again.',
      },
      {
        title: 'Send it to your client',
        body: 'Attach the PDF to a text, WhatsApp message or email. Your draft stays saved in this browser while you work, so you can come back and change it.',
      },
      {
        title: 'Optional: save it with a free account',
        body: 'Create a free account (no card) and tap "Save invoice" next to Download PDF. Saved invoices get running numbers and are listed under Payments with who still owes you. Tap "Mark invoice paid" when the money arrives, or "Share link" to send a plain, read-only invoice link from your own phone.',
        tip: 'Pay buttons, a QR code, emails from PaidQuick and automatic reminders are part of Pro.',
      },
    ],
    cta: { label: 'Open the invoice maker', href: '/invoice' },
  },
  {
    id: 'trial-setup',
    label: 'Guide 2',
    title: 'Start Pro and set up your workspace',
    summary:
      'Try every Pro feature free for 7 days, no card needed. Set things up once and every invoice after is faster.',
    time: '5 minutes',
    plan: 'Pro',
    steps: [
      {
        title: 'Create your account',
        body: 'Tap "Try Pro free for 7 days" or go to paidquickapp.com/signup. Enter your name, email and a password. Check your inbox and confirm your email.',
      },
      {
        title: 'Open your Pro workspace',
        body: 'After signing in, go to your dashboard. The menu has Overview, Payments, Income & tax, Retainers, Estimates and Settings.',
      },
      {
        title: 'Add your logo and color',
        body: 'In Settings, under "Invoice branding", upload your logo (PNG or JPEG) and set your accent color, then tap "Save branding". You can also pick a template and one of 8 colors on each invoice.',
      },
      {
        title: 'Save how clients pay you',
        body: 'Under "Pay Now destinations", fill in the ones you use: Venmo, Cash App, Zelle, PayPal, a Stripe or Square payment link, bank transfer or check. Tap "Save Pay Now settings". These appear as Pay buttons on every invoice link you send.',
      },
      {
        title: 'Set your invoice defaults',
        body: 'Under "Invoice defaults", choose your invoice and estimate numbering, payment terms (days), time zone, an optional late fee and default notes. Tap "Save defaults".',
      },
      {
        title: 'Save your regular services and clients',
        body: 'Under "Saved services", add jobs you do often with their usual price. Under "Saved clients", add your regular customers. You’ll pick them from a list next time instead of typing.',
      },
      {
        title: 'Choose a plan when you’re ready',
        body: 'Before the 7 days end, choose $5/month or $39 for a full year (paid once, no auto-renew). If you don’t choose, you keep the free invoice maker.',
      },
    ],
    cta: { label: 'Try Pro free for 7 days', href: '/signup?plan=monthly' },
  },
  {
    id: 'send-invoice',
    label: 'Guide 3',
    title: 'Send an invoice link and get paid',
    summary:
      'Send a link your client can open on their phone, with Pay buttons for the apps you use. Then confirm the payment.',
    time: '3 minutes',
    plan: 'Pro',
    steps: [
      {
        title: 'Build the invoice',
        body: 'Open the invoice maker while signed in. Pick a saved client (or type a new one with their email), add line items or saved services, and choose a template and color under "More options".',
      },
      {
        title: 'Tap "Email invoice"',
        body: 'Check the client’s email address and send. Your client gets an email with a link to the invoice.',
      },
      {
        title: 'Or send the link by text or WhatsApp',
        body: 'After sending, use "Copy link", "Send by WhatsApp" or "Send by text". The message is filled in for you with the client’s name, invoice number, total and link.',
      },
      {
        title: 'Your client opens the link and pays you',
        body: 'They see the invoice, the balance due and your Pay buttons (Venmo, Cash App, PayPal, Zelle and others). They pay you directly in that app, then tap to let you know they paid.',
      },
      {
        title: 'Confirm the payment',
        body: 'Check your Venmo, Cash App or bank first. Then go to Payments, find the invoice and confirm the report. The invoice is only marked paid after you confirm.',
      },
      {
        title: 'Paid in cash or check?',
        body: 'In Payments, record the payment on that invoice yourself. Partial payments are tracked, and the remaining balance updates automatically.',
      },
    ],
    cta: { label: 'Open Payments', href: '/dashboard/payments' },
  },
  {
    id: 'estimates-deposits',
    label: 'Guide 4',
    title: 'Send an estimate and collect a deposit',
    summary: 'Get a clear yes before you start, and money for materials up front.',
    time: '4 minutes',
    plan: 'Pro',
    steps: [
      {
        title: 'Start a new estimate',
        body: 'Go to Estimates and tap "New estimate".',
      },
      {
        title: 'Fill in the job',
        body: 'Add your details, pick or type the client (with their email), choose the customer document language, then add the line items, tax and notes.',
      },
      {
        title: 'Ask for a deposit (optional)',
        body: 'Enter an amount under "Optional fixed deposit". It shows on the estimate so the client knows what to pay before work starts.',
      },
      {
        title: 'Send it',
        body: 'Tap "Save draft" to finish later, or "Send secure link" to email it. You can also send the review link by WhatsApp or text.',
      },
      {
        title: 'Your client approves',
        body: 'They open the link, review the estimate and tap to approve or decline. If there’s a deposit, they pay it through your payment apps and let you know.',
      },
      {
        title: 'Track the decision',
        body: 'Each estimate in your list shows when it was sent, viewed and decided. Confirm the deposit once you see it in your account.',
      },
      {
        title: 'Turn it into an invoice',
        body: 'On an approved estimate, tap "Send invoice". PaidQuick creates the invoice from the estimate\u2019s details, so you don\u2019t retype anything.',
      },
    ],
    cta: { label: 'Open Estimates', href: '/dashboard/estimates' },
  },
  {
    id: 'invoices-reminders',
    label: 'Guide 5',
    title: 'Reminders, repeat invoices and your numbers',
    summary: 'Let PaidQuick do the follow-up and keep track of what’s coming in.',
    time: '3 minutes',
    plan: 'Pro',
    steps: [
      {
        title: 'Turn on payment reminders',
        body: 'In Payments, open "Reminders" on an unpaid invoice to set friendly email reminders before and after the due date, or send one right now.',
      },
      {
        title: 'Set up repeat invoices',
        body: 'For weekly or monthly clients, go to Retainers, add the client and the line items, pick how often it sends, and save. PaidQuick sends each invoice for you.',
      },
      {
        title: 'Add job photos, permits and receipts',
        body: 'In the invoice or estimate form, open "Photos & attachments". Tap "Take photo" to use your phone camera, "Choose photos" for pictures you already took, or "Attach PDF" for a permit or receipt. Label photos Before or After and add a short caption. Your client sees them on the invoice link and in the PDF, and an estimate’s photos carry over when it becomes an invoice. For an invoice you already sent, use "Add photos or files" in Payments.',
      },
      {
        title: 'Duplicate a past invoice',
        body: 'In Payments, tap "Duplicate" on an invoice to start a new one with the same client and items.',
      },
      {
        title: 'See what you’re owed and what you earned',
        body: 'Payments shows paid, partly paid and unpaid invoices. Income & tax shows money received, money still owed, expenses and receipt photos, plus a tax set-aside estimate.',
      },
      {
        title: 'Give your accountant a file',
        body: 'On the Payments page, export invoices, payments and expenses to a spreadsheet (CSV).',
      },
    ],
    cta: { label: 'Open your dashboard', href: '/dashboard' },
  },
];

const troubleshooting = [
  {
    q: 'The PDF won’t download on my phone.',
    a: 'Inside TikTok, Instagram or Facebook, downloads are often blocked. Tap the ⋯ menu, choose "Open in browser" (Safari or Chrome), and try again.',
  },
  {
    q: 'My client says they didn’t get the email.',
    a: 'Ask them to check spam or junk. You can always send the same link by WhatsApp or text from the invoice.',
  },
  {
    q: 'Can I make the invoice in Spanish?',
    a: 'Yes. Choose Español under "Invoice language". Labels, dates and the "How to pay" box switch to Spanish. What you type yourself stays as you wrote it.',
  },
  {
    q: 'Does PaidQuick hold my money or charge a fee per payment?',
    a: 'No. Clients pay you directly through Venmo, Cash App, PayPal, Zelle, your bank or your own Stripe/Square link. Those providers’ own fees and rules apply.',
  },
  {
    q: 'What do I get free versus Pro?',
    a: 'Free: unlimited invoices, instant PDF, the Classic template, payment info. Pro ($5/month or $39/year): your logo, all 5 templates and 8 colors, invoice links with Pay buttons, estimates and deposits, reminders, repeat invoices, saved clients and services, and payment tracking.',
  },
];

export default function HelpPage() {
  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <header className={styles.intro}>
          <p className={styles.kicker}>PaidQuick Help</p>
          <h1>From blank invoice to paid, step by step.</h1>
          <p className={styles.lead}>
            Pick a guide. Each one walks you through every tap, in order, with tips for the spots
            where people get stuck.
          </p>
        </header>

        <nav id="top-of-guides" aria-label="Guides" className={styles.toc}>
          {guides.map((guide) => (
            <a key={guide.id} href={`#${guide.id}`} className={styles.tocCard}>
              <span className={styles.tocMeta}>
                {guide.label} · {guide.time} ·{' '}
                <span className={guide.plan === 'Free' ? styles.badgeFree : styles.badgePro}>
                  {guide.plan}
                </span>
              </span>
              <span className={styles.tocTitle}>{guide.title}</span>
            </a>
          ))}
        </nav>

        {guides.map((guide) => (
          <section
            key={guide.id}
            id={guide.id}
            aria-labelledby={`${guide.id}-title`}
            className={styles.guide}
          >
            <div className={styles.guideHeader}>
              <p className={styles.kicker}>
                {guide.label} · {guide.time} ·{' '}
                <span className={guide.plan === 'Free' ? styles.badgeFree : styles.badgePro}>
                  {guide.plan}
                </span>
              </p>
              <h2 id={`${guide.id}-title`}>{guide.title}</h2>
              <p className={styles.guideSummary}>{guide.summary}</p>
            </div>
            <ol className={styles.steps}>
              {guide.steps.map((step, index) => (
                <li key={step.title} className={styles.step}>
                  <span className={styles.stepNumber} aria-hidden="true">
                    {index + 1}
                  </span>
                  <div className={styles.stepBody}>
                    <h3>{step.title}</h3>
                    <p>{step.body}</p>
                    {step.tip ? <p className={styles.tip}>Tip: {step.tip}</p> : null}
                  </div>
                </li>
              ))}
            </ol>
            <div className={styles.guideFooter}>
              <Link href={guide.cta.href} className={styles.primaryLink}>
                {guide.cta.label}
              </Link>
              <a href="#top-of-guides" className={styles.backLink}>
                Back to all guides
              </a>
            </div>
          </section>
        ))}

        <section className={styles.guide} aria-labelledby="troubleshooting-title">
          <div className={styles.guideHeader}>
            <p className={styles.kicker}>Stuck?</p>
            <h2 id="troubleshooting-title">Common questions</h2>
          </div>
          <div className={styles.faq}>
            {troubleshooting.map((item) => (
              <details key={item.q} className={styles.faqItem}>
                <summary>{item.q}</summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
          <p className={styles.contactLine}>
            Still need help? <Link href="/contact">Send us a message</Link> and we&apos;ll get back
            to you.
          </p>
        </section>
      </div>
    </main>
  );
}
