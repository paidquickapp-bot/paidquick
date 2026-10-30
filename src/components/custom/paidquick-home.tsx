// @polsia:user-owned — PaidQuick's marketing homepage composition.

import { ArrowRight, BellRing, Check, Scale, WalletCards } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { HowToLink } from '@/components/custom/how-to-link';
import { Reveal } from '@/components/custom/motion-kit/reveal';
import { PaidQuickHomeHeader } from '@/components/custom/paidquick-home-header';
import { PaymentProviderLogo } from '@/components/custom/payment-provider-logo';
import { ProTrialButton } from '@/components/custom/pro-trial-button';
import { JsonLd } from '@/components/custom/seo/structured-data';
import { Button } from '@/components/ui/button';
import { siteDescription, siteName } from '@/lib/brand';
import { createSampleBudgetPlan, formatBudgetCents, sumBudgetEntries } from '@/lib/business/budget';
import {
  getHomeProPricingCopy,
  HOLIDAY_ANNUAL_COPY,
  isHolidayDealAvailable,
  PRO_TRIAL_LIMITS_DISCLOSURE,
  PRO_TRIAL_TERMS,
} from '@/lib/business/pro';
import { siteUrl } from '@/lib/site';
import styles from './paidquick-home.module.css';

const providerMarks = [
  ['cashApp', 'Cash App'],
  ['venmo', 'Venmo'],
  ['paypal', 'PayPal'],
  ['zelle', 'Zelle'],
] as const;

const adminFeatures = [
  {
    title: 'Request deposits',
    description: 'Before buying materials or starting work.',
    icon: WalletCards,
  },
  {
    title: 'Send payment reminders',
    description: 'Follow up on unpaid invoices by email.',
    icon: BellRing,
  },
  {
    title: 'Track outstanding balances',
    description: 'See exactly what clients still owe you.',
    icon: Scale,
  },
] as const;

const freeFeatures = [
  'Create and preview an invoice without an account.',
  '3 free invoice PDFs per month',
  'Three polished invoice templates',
  'PDF emailed after email verification',
  'Budget planner',
] as const;

const proFeatures = [
  'Estimates with client approval',
  'Optional deposit workflows',
  'Hosted invoices and payment options',
  'Follow-up email reminders',
  'Recurring invoices and payment tracking',
] as const;

function getTrialFaqAnswer(holidayDealAvailable: boolean): string {
  const planCopy = holidayDealAvailable
    ? `After 7 days, choose one of two separate Holiday options: the $5/month subscription, locked in for life while that subscription remains active, or the one-time annual purchase: ${HOLIDAY_ANNUAL_COPY} Regular subscription prices are $9/month or $90/year.`
    : 'After 7 days, choose $9/month or $90/year.';

  return `${PRO_TRIAL_LIMITS_DISCLOSURE} ${planCopy} Your account data stays saved and Free features continue. PaidQuick never processes or holds payments; clients pay through your own Venmo, Cash App, PayPal, or Zelle account.`;
}

function getHomeFaqItems(holidayDealAvailable: boolean) {
  return [
    {
      question: 'Can I make an invoice without an account?',
      answer:
        "Create your invoice without an account. Verify your email, and we'll email you the PDF. Free includes 3 invoice PDFs per month.",
    },
    {
      question: 'What does Pro include?',
      answer:
        'Pro adds estimates, optional deposit workflows, hosted invoice links, saved payment destinations, invoice management, reminders, recurring invoices, and payment tracking.',
    },
    {
      question: 'How does the 7-day free trial work?',
      answer: getTrialFaqAnswer(holidayDealAvailable),
    },
    {
      question: 'How do clients pay me?',
      answer:
        'PaidQuick never processes or holds payments. Clients pay through your own Venmo, Cash App, PayPal, or Zelle account, and each provider handles its own fees and terms.',
    },
    {
      question: 'How do follow-up email reminders work?',
      answer:
        'PaidQuick lets you configure follow-up reminders for unpaid invoices, while delivery depends on the email service and the recipient mail system. Check invoice activity for the latest status.',
    },
    {
      question: 'How do I find PaidQuick walkthroughs?',
      answer: (
        <>
          Find step-by-step walkthroughs for invoices, the Pro trial, estimates, deposits, and
          reminders in the{' '}
          <Link className={styles.faqHelpLink} href="/help">
            PaidQuick help hub
          </Link>
          .
        </>
      ),
    },
  ] as const;
}

const latestBlogPosts = [
  {
    title: 'How to Create an Invoice (Free Template)',
    category: 'Invoice guide',
    href: '/blog/how-to-create-an-invoice',
  },
  {
    title: 'How to Create a Monthly Budget as a Freelancer',
    category: 'Budgeting guide',
    href: '/blog/freelancer-monthly-budget',
  },
  {
    title: 'How to get clients to pay you with Venmo, Cash App or Zelle',
    category: 'Payment guide',
    href: '/blog/get-clients-to-pay-with-venmo-cash-app-or-zelle',
  },
] as const;

const sampleBudget = createSampleBudgetPlan();

function formatSampleBudgetAmount(amountCents: number) {
  return formatBudgetCents(amountCents).replace(/\.00$/, '');
}

function Logo() {
  return (
    <Link href="/" prefetch={false} className={styles.brand} aria-label="PaidQuick home">
      <Image src="/icon.svg" alt="PaidQuick logo" width={34} height={34} priority />
      <span>PaidQuick</span>
    </Link>
  );
}

function Cta({
  href,
  children,
  variant = 'default',
  showArrow = true,
}: {
  href: string;
  children: ReactNode;
  variant?: 'default' | 'outline';
  showArrow?: boolean;
}) {
  const trialPlan = href.endsWith('plan=monthly') ? 'monthly' : null;

  if (trialPlan) {
    return (
      <ProTrialButton
        plan={trialPlan}
        size="lg"
        variant={variant}
        className={variant === 'default' ? styles.primaryCta : styles.secondaryCta}
      >
        {children}
        {showArrow ? <ArrowRight aria-hidden="true" size={16} /> : null}
      </ProTrialButton>
    );
  }

  return (
    <Button
      asChild
      size="lg"
      variant={variant}
      className={variant === 'default' ? styles.primaryCta : styles.secondaryCta}
    >
      <Link
        href={href}
        data-paidquick-funnel={
          href.includes('/pro') || href.includes('/signup') ? 'free-trial-cta' : undefined
        }
      >
        {children}
        {showArrow ? <ArrowRight aria-hidden="true" size={16} /> : null}
      </Link>
    </Button>
  );
}

function InvoicePreview() {
  return (
    <figure className={styles.invoicePreview}>
      <div className={styles.invoicePreviewChrome}>
        <span>Illustrative sample invoice</span>
        <span>#1042</span>
      </div>
      <div className={styles.invoiceSheet}>
        <div className={styles.invoiceHeader}>
          <div className={styles.invoiceBrand}>
            <Image src="/icon.svg" alt="PaidQuick logo" width={24} height={24} />
            <strong>PaidQuick</strong>
          </div>
          <div className={styles.invoiceHeadingMeta}>
            <strong>Invoice #1042</strong>
          </div>
        </div>

        <div className={styles.invoiceAddressGrid}>
          <div>
            <span className={styles.invoiceLabel}>From</span>
            <strong>Sample Painting Co.</strong>
            <span>123 Maple Street</span>
            <span>Denver, CO 80203</span>
            <span>samplepainting.co</span>
            <span>hello@samplepainting.co</span>
          </div>
          <div>
            <span className={styles.invoiceLabel}>Bill to</span>
            <strong>Sample Client</strong>
            <span>456 Oak Avenue</span>
            <span>Denver, CO 80204</span>
            <span>client@example.com</span>
          </div>
        </div>

        <table className={styles.invoiceTable}>
          <thead>
            <tr>
              <th>Description</th>
              <th>Qty</th>
              <th>Rate</th>
              <th>Amount</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Interior painting</td>
              <td>1</td>
              <td>$1,000.00</td>
              <td>$1,000.00</td>
            </tr>
          </tbody>
        </table>

        <div className={styles.invoiceTotals}>
          <div>
            <span>Job total</span>
            <strong>$1,000.00</strong>
          </div>
          <div>
            <span>Deposit received</span>
            <strong>-$250.00</strong>
          </div>
          <div className={styles.balanceDue}>
            <span>Balance due</span>
            <strong>$750.00</strong>
          </div>
        </div>

        <div className={styles.invoicePayButton}>
          <span className={styles.invoicePayLabel}>Pay remaining balance</span>
          <span className={styles.invoiceSampleNotice}>Sample only—not a payable invoice.</span>
        </div>
      </div>
    </figure>
  );
}

function BudgetPreview() {
  const incomeTotal = sumBudgetEntries(sampleBudget.income);
  const expensesTotal = sumBudgetEntries(sampleBudget.bills);
  const remaining = incomeTotal - expensesTotal;

  return (
    <div className={styles.budgetPreview}>
      <div className={styles.budgetPreviewHeader}>
        <div>
          <p className={styles.budgetLabel}>Monthly Budget</p>
          <h3>Sample month</h3>
        </div>
        <span className={styles.editTag}>Example</span>
      </div>
      <div className={styles.budgetSummary}>
        <div>
          <span>Money in</span>
          <strong>{formatSampleBudgetAmount(incomeTotal)}</strong>
        </div>
        <div>
          <span>Expenses</span>
          <strong>{formatSampleBudgetAmount(expensesTotal)}</strong>
        </div>
        <div className={styles.budgetRemaining}>
          <span>Remaining</span>
          <strong>{formatSampleBudgetAmount(remaining)}</strong>
        </div>
      </div>
      <div className={styles.budgetDetails}>
        <div>
          <p>Income</p>
          {sampleBudget.income.map((entry) => (
            <span className={styles.budgetDetailRow} key={entry.id}>
              {entry.label}
              <strong>{formatSampleBudgetAmount(entry.amountCents)}</strong>
            </span>
          ))}
        </div>
        <div>
          <p>Expenses</p>
          {sampleBudget.bills.map((entry) => (
            <span className={styles.budgetDetailRow} key={entry.id}>
              {entry.label}
              <strong>{formatSampleBudgetAmount(entry.amountCents)}</strong>
            </span>
          ))}
        </div>
      </div>
      <p className={styles.budgetCaption}>Illustrative sample • Before taxes and savings</p>
    </div>
  );
}

function MiniInvoiceVisual() {
  return (
    <div className={styles.miniInvoice} aria-hidden="true">
      <div className={styles.miniInvoiceTop}>
        <span className={styles.miniInvoiceRow}>Invoice #1042</span>
        <strong>$1,000.00</strong>
      </div>
      <div className={styles.miniInvoiceLine}>
        <span className={styles.miniInvoiceRow}>Interior painting</span>
        <strong>$1,000.00</strong>
      </div>
      <div className={styles.miniInvoiceTotals}>
        <span className={styles.miniInvoiceRow}>
          Subtotal <strong>$1,000.00</strong>
        </span>
        <span className={styles.miniInvoiceRow}>
          Deposit received <strong>-$250.00</strong>
        </span>
        <span className={`${styles.miniInvoiceRow} ${styles.miniInvoiceTotal}`}>
          Balance due <strong>$750.00</strong>
        </span>
      </div>
    </div>
  );
}

function PaymentGridVisual() {
  return (
    <div className={styles.paymentGridVisual} aria-hidden="true">
      {providerMarks.map(([methodKey, label]) => (
        <span className={styles.paymentLogoCell} key={methodKey} title={label}>
          <PaymentProviderLogo methodKey={methodKey} label={label} />
        </span>
      ))}
    </div>
  );
}

function ReminderVisual() {
  return (
    <div className={styles.reminderVisual} aria-hidden="true">
      <div className={styles.reminderIcon}>
        <BellRing size={18} />
      </div>
      <div>
        <strong>Payment reminder</strong>
        <span className={styles.reminderInvoice}>Invoice #1042</span>
        <b className={styles.reminderBalance}>Balance due $750.00</b>
      </div>
    </div>
  );
}

function FeatureList({ items }: { items: readonly string[] }) {
  return (
    <ul className={styles.featureList}>
      {items.map((item) => (
        <li key={item}>
          <Check aria-hidden="true" size={16} />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

function HomeHolidayBanner({ visible }: { visible: boolean }) {
  if (!visible) return null;

  return (
    <Link className={styles.holidayBanner} href="/start">
      <span>Holiday Deal</span>
      <span>$5/month locked for life · See the offer</span>
    </Link>
  );
}

function HomeHero({ holidayDealAvailable }: { holidayDealAvailable: boolean }) {
  return (
    <section className={styles.hero} aria-labelledby="home-title">
      <div className={styles.section}>
        <div className={`${styles.heroGrid} ${holidayDealAvailable ? styles.holidayHeroGrid : ''}`}>
          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}>PaidQuick for independent work</p>
            <h1 id="home-title">
              <span>Send the estimate.</span>
              <span>Collect the deposit.</span>
              <span>Get paid.</span>
            </h1>
            <p className={styles.heroLead}>
              Send estimates, collect deposits, and see what clients still owe.
            </p>
            {holidayDealAvailable ? (
              <section className={styles.holidayOffer} aria-labelledby="holiday-offer-title">
                <p className={styles.holidayOfferLabel}>Limited-time Pro pricing</p>
                <h2 id="holiday-offer-title">Holiday Deal: $5/month, locked in for life</h2>
                <p className={styles.holidayOfferAnnual}>{HOLIDAY_ANNUAL_COPY}</p>
                <p className={styles.holidayOfferDetails}>
                  Regular $9/month or $90/year. 7-day free trial, no card needed. Ends Dec 31.
                </p>
                <Link href="/start">See Holiday Deal options</Link>
              </section>
            ) : null}
            <div className={styles.heroActions}>
              <Cta href="/signup?plan=monthly">Start my 7-day free trial, no card needed</Cta>
              <Cta href="/invoice" variant="outline">
                Make a free invoice
              </Cta>
            </div>
            <p className={styles.trialNote}>
              {holidayDealAvailable
                ? 'Start with a 7-day free trial, no card needed. After your trial, choose a Holiday Deal option.'
                : PRO_TRIAL_TERMS}
            </p>
            <div className={styles.providerStrip}>
              <span>Use the payment apps you already have</span>
              <ul aria-label="Supported payment providers">
                {providerMarks.map(([methodKey, label]) => (
                  <li key={methodKey}>
                    <PaymentProviderLogo methodKey={methodKey} label={label} />
                    <span>{label}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className={styles.heroPreview}>
            <InvoicePreview />
          </div>
        </div>
      </div>
    </section>
  );
}

export function PaidQuickFirstPaint() {
  const holidayDealAvailable = isHolidayDealAvailable();

  return (
    <div className={styles.page}>
      <HomeHolidayBanner visible={holidayDealAvailable} />
      <PaidQuickHomeHeader staticAccountLinks />
      <main>
        <HomeHero holidayDealAvailable={holidayDealAvailable} />
      </main>
    </div>
  );
}

export function PaidQuickHome() {
  const homePricing = getHomeProPricingCopy();
  const holidayDealAvailable = homePricing.holidayDealAvailable;
  const homeFaqItems = getHomeFaqItems(holidayDealAvailable);
  const trialFaqAnswer = getTrialFaqAnswer(holidayDealAvailable);
  return (
    <div className={styles.page}>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'Organization',
          name: siteName,
          url: siteUrl,
          logo: `${siteUrl}/icon.svg`,
        }}
      />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'SoftwareApplication',
          name: siteName,
          applicationCategory: 'BusinessApplication',
          operatingSystem: 'Web',
          description: siteDescription,
          url: siteUrl,
          image: `${siteUrl}/sample-invoice-og.png?v=2`,
        }}
      />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: [
            {
              '@type': 'Question',
              name: 'Can I make an invoice without an account?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: "Create your invoice without an account. Verify your email, and we'll email you the PDF. Free includes 3 invoice PDFs per month.",
              },
            },
            {
              '@type': 'Question',
              name: 'What does Pro include?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'Pro adds estimates, optional deposit workflows, hosted invoice links, saved payment destinations, invoice management, reminders, recurring invoices, and payment tracking.',
              },
            },
            {
              '@type': 'Question',
              name: 'How does the 7-day free trial work?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: trialFaqAnswer,
              },
            },
            {
              '@type': 'Question',
              name: 'How do clients pay me?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'PaidQuick never processes or holds payments. Clients pay through your own Venmo, Cash App, PayPal, or Zelle account, and each provider handles its own fees and terms.',
              },
            },
            {
              '@type': 'Question',
              name: 'How do follow-up email reminders work?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'PaidQuick lets you configure follow-up reminders for unpaid invoices, while delivery depends on the email service and the recipient mail system. Check invoice activity for the latest status.',
              },
            },
            {
              '@type': 'Question',
              name: 'How do I find PaidQuick walkthroughs?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'Find step-by-step walkthroughs for invoices, the Pro trial, estimates, deposits, and reminders in the PaidQuick help hub.',
              },
            },
          ],
        }}
      />
      <HomeHolidayBanner visible={holidayDealAvailable} />
      <PaidQuickHomeHeader />
      <main>
        <HomeHero holidayDealAvailable={holidayDealAvailable} />

        <section id="why-paidquick" className={styles.adminSection} aria-labelledby="admin-heading">
          <div className={styles.section}>
            <Reveal className={styles.sectionIntro} as="div">
              <p className={styles.sectionEyebrow}>Less admin</p>
              <h2 id="admin-heading">Less admin. More time for your business.</h2>
            </Reveal>
            <div className={styles.adminGrid}>
              {adminFeatures.map(({ title, description, icon: Icon }) => (
                <Reveal className={styles.adminCard} as="article" key={title}>
                  <span className={styles.iconCircle}>
                    <Icon aria-hidden="true" size={20} />
                  </span>
                  <div>
                    <h3>{title}</h3>
                    <p>{description}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section id="budget" className={styles.budgetSection} aria-labelledby="budget-heading">
          <div className={`${styles.section} ${styles.splitSection}`}>
            <Reveal className={styles.sectionCopy} as="div">
              <p className={styles.sectionEyebrow}>A clearer picture of your money</p>
              <h2 id="budget-heading">Plan your month. Know what's left.</h2>
              <p>See your income, expenses, and remaining budget—all in one place.</p>
              <p>
                Try a sample budget. Change the numbers and see how your monthly picture changes.
              </p>
              <div className={styles.budgetActions}>
                <Cta href="/budget">Try the Budget Planner</Cta>
                <p>Explore the example without changing your saved budget.</p>
              </div>
            </Reveal>
            <Reveal className={styles.previewFrame} variant="scale" as="figure">
              <BudgetPreview />
            </Reveal>
          </div>
        </section>

        <section id="work" className={styles.workSection} aria-labelledby="work-heading">
          <div className={styles.section}>
            <Reveal className={styles.sectionIntro} as="div">
              <p className={styles.sectionEyebrow}>Built around your work</p>
              <h2 id="work-heading">Look professional. Make getting paid simpler.</h2>
              <p>Clear invoices, familiar payment options, and less time spent following up.</p>
            </Reveal>
            <div className={styles.workGrid}>
              <Reveal className={styles.workCard} as="article">
                <MiniInvoiceVisual />
                <h3>Invoices you're proud to send.</h3>
                <p>
                  Create professional PDFs with clear line items, tax, due dates, and payment
                  instructions.
                </p>
              </Reveal>
              <Reveal className={styles.workCard} delay={0.04} as="article">
                <PaymentGridVisual />
                <h3>Your payment apps. Your money.</h3>
                <p>Clients pay you through the payment provider you already use.</p>
                <p>
                  PaidQuick does not process or hold client payments. Your provider's fees and
                  payout terms apply.
                </p>
              </Reveal>
              <Reveal className={styles.workCard} delay={0.08} as="article">
                <ReminderVisual />
                <h3>Less chasing. More time back.</h3>
                <p>
                  Set up follow-up email reminders for unpaid invoices and keep outstanding balances
                  in view.
                </p>
              </Reveal>
            </div>
          </div>
        </section>

        <section id="pricing" className={styles.pricingSection} aria-labelledby="pricing-heading">
          <div className={styles.section}>
            <Reveal className={styles.sectionIntro} as="div">
              <p className={styles.sectionEyebrow}>Simple pricing. Less payment admin.</p>
              <h2 id="pricing-heading">Start free. Put Pro to work.</h2>
              <p>
                Professional invoices today. Estimates, deposits, and payment tracking when you need
                more.
              </p>
            </Reveal>
            <div className={styles.priceGrid}>
              <article className={styles.priceCard}>
                <p className={styles.priceEyebrow}>Free</p>
                <h3>A polished invoice. No subscription.</h3>
                <p className={styles.priceAmount}>$0</p>
                <FeatureList items={freeFeatures} />
                <Cta href="/invoice" variant="outline" showArrow={false}>
                  Make a free invoice
                </Cta>
              </article>
              <article className={`${styles.priceCard} ${styles.proCard}`}>
                <p className={styles.planTag}>{homePricing.label}</p>
                <p className={styles.priceEyebrow}>PaidQuick Pro</p>
                <h3>From estimate to final payment.</h3>
                <p className={styles.priceAmount}>
                  {homePricing.amount}
                  <span className={styles.pricePeriod}>{homePricing.period}</span>
                </p>
                {homePricing.lifetimeCopy ? (
                  <p className={styles.priceQualifier}>{homePricing.lifetimeCopy}</p>
                ) : null}
                {homePricing.offerLine ? (
                  <p className={styles.trialPrice}>{homePricing.offerLine}</p>
                ) : null}
                <p className={styles.trialPrice}>{homePricing.trialLine}</p>
                <FeatureList items={proFeatures} />
                <div className={styles.priceActions}>
                  <Cta href="/signup?plan=monthly" showArrow={false}>
                    Start my 7-day free trial, no card needed
                  </Cta>
                </div>
                {homePricing.smallPrint ? (
                  <p className={styles.finePrint}>{homePricing.smallPrint}</p>
                ) : null}
                <HowToLink guide="trial-setup" />
              </article>
            </div>
          </div>
        </section>

        <section className={styles.blogSection} aria-labelledby="blog-heading">
          <div className={styles.section}>
            <Reveal className={styles.sectionIntro} as="div">
              <p className={styles.sectionEyebrow}>Ideas for the work behind the work</p>
              <h2 id="blog-heading">From the blog</h2>
            </Reveal>
            <div className={styles.blogGrid}>
              {latestBlogPosts.map((post) => (
                <Link className={styles.blogCard} href={post.href} key={post.href}>
                  <span className={styles.blogCategory}>{post.category}</span>
                  <h3>{post.title}</h3>
                  <span className={styles.blogReadLink}>Read the guide</span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section id="faq" className={styles.faqSection} aria-labelledby="faq-heading">
          <div className={`${styles.section} ${styles.faqLayout}`}>
            <Reveal className={styles.sectionIntro} as="div">
              <p className={styles.sectionEyebrow}>Before you start</p>
              <h2 id="faq-heading">A few answers. Then you're ready.</h2>
              <p>Simple tools. Clear next steps.</p>
            </Reveal>
            <div className={styles.faqList}>
              {homeFaqItems.map((item, index) => (
                <details className={styles.faqItem} key={item.question} open={index === 0}>
                  <summary>{item.question}</summary>
                  <p>{item.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className={styles.finalCta} aria-labelledby="final-heading">
          <div className={styles.finalCopy}>
            <p className={styles.sectionEyebrow}>One less thing to chase</p>
            <h2 id="final-heading">Less time chasing payments. More time growing your business.</h2>
          </div>
          <div className={styles.finalDetails}>
            <Cta href="/signup?plan=monthly" showArrow={false}>
              Start my 7-day free trial, no card needed
            </Cta>
            <p>
              {holidayDealAvailable
                ? `Start with a 7-day free trial, no card needed. After the trial, choose one of two separate Holiday options: the $5/month subscription, locked in for life while active, or the one-time annual purchase: ${HOLIDAY_ANNUAL_COPY} Regular subscription prices are $9/month or $90/year.`
                : PRO_TRIAL_TERMS}
            </p>
            <p>
              No card is needed. After 7 days, Pro pauses until you choose a plan. PaidQuick never
              processes or holds payments; clients pay through your Venmo, Cash App, PayPal, or
              Zelle account.
            </p>
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <div>
            <Logo />
            <p>Estimates. Invoices. A clearer view of your money.</p>
          </div>
          <nav className={styles.footerLinks} aria-label="Footer links">
            <Link href="/invoice">Free invoice</Link>
            <Link href="/budget">Budget planner</Link>
            <Link href="/invoice-templates">Invoice templates</Link>
            <Link href="/estimate-template/lawn-care">Lawn care estimates</Link>
            <Link href="/estimate-template/pressure-washing">Pressure washing estimates</Link>
            <Link href="/estimate-template/painting">Painting estimates</Link>
            <Link href="/estimate-template/cleaning">Cleaning estimates</Link>
            <Link href="/blog">Guides</Link>
            <Link href="/compare/invoice-fly">Compare</Link>
            <Link href="/help">Help</Link>
            <Link href="/contact">Contact</Link>
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
