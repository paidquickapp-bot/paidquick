// @polsia:user-owned — PaidQuick's marketing homepage composition ("Bright premium").

import {
  ArrowRight,
  BadgeCheck,
  Check,
  FileSignature,
  Gift,
  HandCoins,
  Languages,
  Lock,
  Plus,
  QrCode,
  WalletCards,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { FounderStory } from '@/components/custom/founder-story';
import { HomeDemoVideo } from '@/components/custom/home-demo-video';
import { HowToLink } from '@/components/custom/how-to-link';
import { InvoiceFanTilt } from '@/components/custom/invoice-fan-tilt';
import { Reveal } from '@/components/custom/motion-kit/reveal';
import { PaidQuickHomeHeader } from '@/components/custom/paidquick-home-header';
import { PaymentProviderLogo } from '@/components/custom/payment-provider-logo';
import { ProTrialButton } from '@/components/custom/pro-trial-button';
import { PublicInvoiceCountBadge } from '@/components/custom/public-invoice-count-badge';
import { JsonLd } from '@/components/custom/seo/structured-data';
import { TapToPayDemo } from '@/components/custom/tap-to-pay-demo';
import { TestimonialsSection } from '@/components/custom/testimonials-section';
import { PrivacyChoicesLink } from '@/components/custom/tiktok-pixel';
import { Button } from '@/components/ui/button';
import { siteDescription, siteName } from '@/lib/brand';
import { INVOICE_ACCENT_SWATCHES, INVOICE_TEMPLATES } from '@/lib/business/invoice-templates';
import {
  getHomeProPricingCopy,
  getPublicProPricingSummary,
  PRO_TRIAL_LIMITS_DISCLOSURE,
  PRO_TRIAL_TERMS,
  PRO_YEARLY_PRICE_USD,
  PRO_YEARLY_SAVINGS_PERCENT,
} from '@/lib/business/pro';
import { siteUrl } from '@/lib/site';
import styles from './paidquick-home.module.css';

const providerMarks = [
  ['venmo', 'Venmo'],
  ['cashApp', 'Cash App'],
  ['paypal', 'PayPal'],
  ['zelle', 'Zelle'],
] as const;

const INVOICE_IMAGE_WIDTH = 935;
const INVOICE_IMAGE_HEIGHT = 1210;

const templateImages: Record<(typeof INVOICE_TEMPLATES)[number]['id'], string> = {
  classic: '/assets/invoices/invoice-classic.webp',
  modern: '/assets/invoices/invoice-modern.webp',
  minimal: '/assets/invoices/invoice-minimal.webp',
  bold: '/assets/invoices/invoice-bold.webp',
  contractor: '/assets/invoices/invoice-contractor.webp',
};

/** One-tap starts: opens the free editor with that trade's typical line items filled in. */
const heroTrades = [
  ['lawn-care', 'Lawn care'],
  ['cleaning', 'Cleaning'],
  ['handyman', 'Handyman'],
  ['pressure-washing', 'Pressure washing'],
  ['painting', 'Painting'],
  ['plumbing', 'Plumbing'],
  ['electrician', 'Electrician'],
  ['hvac', 'HVAC'],
] as const;

const steps = [
  {
    title: 'Send the estimate',
    description: 'A clean estimate your client can review and approve from their phone.',
    icon: FileSignature,
  },
  {
    title: 'Collect the deposit',
    description: 'Ask for a deposit before you buy materials or start the job.',
    icon: WalletCards,
  },
  {
    title: 'Your client pays you',
    description: 'Clients tap Pay and open your own payment app. The money goes straight to you.',
    icon: HandCoins,
  },
] as const;

const freeFeatures = [
  'Unlimited invoices, no signup',
  'Instant PDF download',
  'Classic invoice template',
  'Add your Venmo, Cash App, PayPal or Zelle',
  'Invoices in English or Spanish',
] as const;

const proFeatures = [
  'All 5 templates, 8 accent colors and your logo',
  'Estimates with client approval and deposits',
  'Hosted invoice links with Pay buttons',
  'Follow-up email reminders',
  'Recurring invoices and payment tracking',
] as const;

const latestBlogPosts = [
  { title: 'How to create an invoice', href: '/blog/how-to-create-an-invoice' },
  {
    title: 'Get clients to pay with Venmo, Cash App or Zelle',
    href: '/blog/get-clients-to-pay-with-venmo-cash-app-or-zelle',
  },
  { title: 'Contractor invoice essentials', href: '/blog/contractor-invoice-essentials' },
] as const;

function getTrialFaqAnswer(): string {
  return `${PRO_TRIAL_LIMITS_DISCLOSURE} ${getPublicProPricingSummary()} Your account data stays saved and Free features continue. PaidQuick never processes or holds payments; clients pay through your own Venmo, Cash App, PayPal, or Zelle account.`;
}

function getHomeFaqItems() {
  return [
    {
      question: 'Can I make an invoice without an account?',
      answer:
        'Yes. Make unlimited free invoices with no signup and download the PDF instantly. No account or email needed.',
    },
    {
      question: 'What does Pro include?',
      answer:
        'Pro adds estimates, optional deposit workflows, hosted invoice links, saved payment destinations, invoice management, reminders, recurring invoices, and payment tracking.',
    },
    {
      question: 'How does the 7-day free trial work?',
      answer: getTrialFaqAnswer(),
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
          <Link className={styles.inlineLink} href="/help">
            PaidQuick help hub
          </Link>
          .
        </>
      ),
    },
  ] as const;
}

function Logo() {
  return (
    <Link href="/" prefetch={false} className={styles.brand} aria-label="PaidQuick home">
      <Image src="/icon.svg" alt="" width={30} height={30} />
      <span>PaidQuick</span>
    </Link>
  );
}

function Cta({
  href,
  children,
  variant = 'default',
  showArrow = true,
  className,
}: {
  href: string;
  children: ReactNode;
  variant?: 'default' | 'outline';
  showArrow?: boolean;
  className?: string;
}) {
  const trialPlan = href.endsWith('plan=monthly') ? 'monthly' : null;
  const classes = [variant === 'default' ? styles.primaryCta : styles.secondaryCta, className]
    .filter(Boolean)
    .join(' ');

  if (trialPlan) {
    return (
      <ProTrialButton plan={trialPlan} size="lg" variant={variant} className={classes}>
        {children}
        {showArrow ? <ArrowRight aria-hidden="true" size={16} /> : null}
      </ProTrialButton>
    );
  }

  return (
    <Button asChild size="lg" variant={variant} className={classes}>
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

function InvoiceFan() {
  return (
    <figure className={styles.fan}>
      <InvoiceFanTilt className={styles.fanStage}>
        <div className={`${styles.fanCard} ${styles.fanBack}`}>
          <Image
            src="/assets/invoices/invoice-classic.webp"
            alt="Sample invoice in the Classic template"
            width={INVOICE_IMAGE_WIDTH}
            height={INVOICE_IMAGE_HEIGHT}
            sizes="300px"
          />
        </div>
        <div className={`${styles.fanCard} ${styles.fanMiddle}`}>
          <Image
            src="/assets/invoices/invoice-bold.webp"
            alt="Sample invoice in the Bold template"
            width={INVOICE_IMAGE_WIDTH}
            height={INVOICE_IMAGE_HEIGHT}
            sizes="300px"
          />
        </div>
        <div className={`${styles.fanCard} ${styles.fanFront}`}>
          <Image
            src="/assets/invoices/invoice-modern.webp"
            alt="Sample invoice in the Modern template for Green Lawn Care, balance due $640.93"
            width={INVOICE_IMAGE_WIDTH}
            height={INVOICE_IMAGE_HEIGHT}
            sizes="(max-width: 900px) 82vw, 360px"
            priority
          />
        </div>
        <div className={styles.fanBadge} aria-hidden="true">
          <span>Balance due</span>
          <strong>$640.93</strong>
        </div>
      </InvoiceFanTilt>
      <figcaption className={styles.fanCaption}>Real PaidQuick invoices, sample data.</figcaption>
    </figure>
  );
}

function HomeHero({ titleTag = 'h1' }: { titleTag?: 'h1' | 'p' }) {
  const Title = titleTag;
  return (
    <section className={styles.hero} aria-labelledby={titleTag === 'h1' ? 'home-title' : undefined}>
      <div className={`${styles.container} ${styles.heroGrid}`}>
        <Reveal className={styles.heroCopy} trigger="load" as="div">
          <p className={styles.eyebrow}>Invoices &amp; estimates for service pros</p>
          <Title id={titleTag === 'h1' ? 'home-title' : undefined} className={styles.heroTitle}>
            Invoices that look as good as <em>your work.</em>
          </Title>
          <p className={styles.heroLead}>
            Free invoices in English or Spanish, with your Venmo, Cash App, PayPal or Zelle details.
            With Pro ($5/month), ask for a deposit before the job and add Pay Now buttons so your
            client pays you directly.
          </p>
          <div className={styles.heroActions}>
            <Cta href="/invoice">Make a free invoice — no signup</Cta>
            <Cta href="/signup?plan=monthly" variant="outline" showArrow={false}>
              Try Pro free for 7 days
            </Cta>
          </div>
          <ul className={styles.trustLine} aria-label="Good to know">
            <li>No card to start</li>
            <li>Payments go straight to you</li>
            <li>English &amp; Español</li>
          </ul>
          <nav className={styles.tradeStarts} aria-labelledby="hero-trades-label">
            <p id="hero-trades-label" className={styles.tradeStartsLabel}>
              Or start with your trade:
            </p>
            <ul className={styles.tradeChips}>
              {heroTrades.map(([slug, label]) => (
                <li key={slug}>
                  <Link
                    href={`/invoice?trade=${slug}`}
                    prefetch={false}
                    className={styles.tradeChip}
                    data-paidquick-funnel="hero-trade-start"
                  >
                    {label}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/invoice-templates" prefetch={false} className={styles.tradeChipMore}>
                  All trades
                  <ArrowRight aria-hidden="true" size={14} />
                </Link>
              </li>
            </ul>
          </nav>
        </Reveal>
        <Reveal className={styles.heroVisual} trigger="load" delay={0.08} as="div">
          <InvoiceFan />
        </Reveal>
      </div>
    </section>
  );
}

/** "Why I built PaidQuick", directly under the hero's main call to action (William, Nov 14, 2026). */
function FounderSection() {
  return (
    <div className={`${styles.container} ${styles.founderWrap}`}>
      <FounderStory language="en" />
    </div>
  );
}

function VideoSection() {
  return (
    <section className={`${styles.section} ${styles.videoSection}`} aria-labelledby="video-title">
      <div className={`${styles.container} ${styles.videoGrid}`}>
        <Reveal className={styles.videoColumn} as="div">
          <HomeDemoVideo defaultLanguage="en" />
        </Reveal>
        <Reveal className={styles.videoCopy} delay={0.06} as="div">
          <p className={styles.eyebrow}>See it in 50 seconds</p>
          <h2 id="video-title" className={styles.sectionTitle}>
            Show the work. <em>Keep track of the money.</em>
          </h2>
          <p className={styles.sectionLead}>
            One example painting job for Rivera Painting Co. Make a professional invoice on your
            phone for free, with no signup, and add your Venmo, Cash App, PayPal or Zelle. With Pro,
            send an estimate that asks for a $600 deposit: Maria pays you directly by Venmo, taps
            “I’ve paid,” and you confirm it when the money arrives. PaidQuick then shows the $1,250
            still owed and can send the reminders for you. One tap switches the invoice labels to
            Spanish; your own descriptions stay exactly as you typed them.
          </p>
          <p className={styles.sectionLead} style={{ fontSize: '0.8125rem' }}>
            Example customer and amounts. Free: invoices, PDF download, payment details and English
            or Spanish labels. Pro: estimates, deposits, payment reports and automatic reminders
            (7-day free trial, no card, then $5/month or $39/year). PaidQuick never holds your
            money.
          </p>
        </Reveal>
      </div>
    </section>
  );
}

function TrustStrip() {
  return (
    <section id="why-paidquick" className={styles.trustStrip} aria-label="Payments and languages">
      <div className={`${styles.container} ${styles.trustInner}`}>
        <div className={styles.trustGroup}>
          <span className={styles.trustLabel}>Clients pay with</span>
          <ul className={styles.providerList} aria-label="Supported payment apps">
            {providerMarks.map(([methodKey, label]) => (
              <li key={methodKey}>
                <span className={styles.logoBox}>
                  <PaymentProviderLogo methodKey={methodKey} label={label} />
                </span>
                <span>{label}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className={styles.trustFacts}>
          <span className={styles.trustFact}>
            <Lock aria-hidden="true" size={16} />
            Secure checkout by Stripe
          </span>
          <span className={styles.trustFact}>
            <Languages aria-hidden="true" size={16} />
            Bilingual invoices
          </span>
        </div>
      </div>
    </section>
  );
}

function TemplateGallery() {
  return (
    <section id="templates" className={styles.section} aria-labelledby="templates-heading">
      <div className={styles.container}>
        <Reveal className={styles.sectionIntro} as="div">
          <p className={styles.kicker}>Templates</p>
          <h2 id="templates-heading" className={styles.sectionTitle}>
            {INVOICE_TEMPLATES.length} designer templates. {INVOICE_ACCENT_SWATCHES.length} colors.
          </h2>
          <p className={styles.sectionLead}>
            Start free with Classic. Pro unlocks every template, your logo and an accent color that
            matches your truck, your shirts or your sign.
          </p>
          <ul className={styles.swatches} aria-label="Accent colors">
            {INVOICE_ACCENT_SWATCHES.map((swatch) => (
              <li key={swatch.value} title={swatch.name}>
                <span style={{ background: swatch.value }} aria-hidden="true" />
                <span className="sr-only">{swatch.name}</span>
              </li>
            ))}
          </ul>
        </Reveal>
        <ul className={styles.galleryRow} aria-label="Invoice templates">
          {INVOICE_TEMPLATES.map((template, index) => (
            <Reveal as="li" className={styles.galleryItem} delay={index * 0.05} key={template.id}>
              <div className={styles.galleryPaper}>
                <Image
                  src={templateImages[template.id]}
                  alt={`Sample invoice in the ${template.name} template`}
                  width={INVOICE_IMAGE_WIDTH}
                  height={INVOICE_IMAGE_HEIGHT}
                  sizes="(max-width: 760px) 62vw, 220px"
                />
              </div>
              <div className={styles.galleryMeta}>
                <strong>{template.name}</strong>
                <span className={template.proOnly ? styles.tagPro : styles.tagFree}>
                  {template.proOnly ? 'Pro' : 'Free'}
                </span>
              </div>
              <p>{template.description}</p>
            </Reveal>
          ))}
        </ul>
        <p className={styles.footnote}>
          Samples shown with a Pro logo. Free invoices use the Classic template.
        </p>
      </div>
    </section>
  );
}

function StepsSection() {
  return (
    <section
      id="how-it-works"
      className={`${styles.section} ${styles.sectionMist}`}
      aria-labelledby="steps-heading"
    >
      <span id="work" className={styles.anchor} aria-hidden="true" />
      <div className={styles.container}>
        <Reveal className={styles.sectionIntro} as="div">
          <p className={styles.kicker}>How it works</p>
          <h2 id="steps-heading" className={styles.sectionTitle}>
            From estimate to paid.
          </h2>
          <p className={styles.sectionLead}>
            One tidy flow for every job, whether it&apos;s a lawn, a living room or a leaky faucet.
          </p>
        </Reveal>
        <ol className={styles.steps}>
          {steps.map(({ title, description, icon: Icon }, index) => (
            <Reveal as="li" className={styles.step} delay={index * 0.06} key={title}>
              <div className={styles.stepHead}>
                <span className={styles.stepIcon}>
                  <Icon aria-hidden="true" size={22} strokeWidth={1.6} />
                </span>
                <span className={styles.stepNumber}>0{index + 1}</span>
              </div>
              <h3>{title}</h3>
              <p>{description}</p>
            </Reveal>
          ))}
        </ol>
        <p className={styles.footnote}>
          Estimates, deposits and hosted invoices are part of Pro. PaidQuick never processes or
          holds payments.
        </p>
      </div>
    </section>
  );
}

function PhoneSection() {
  return (
    <section className={styles.section} aria-labelledby="pay-page-heading">
      <div className={`${styles.container} ${styles.split}`}>
        <Reveal className={styles.splitCopy} as="div">
          <p className={styles.kicker}>Hosted invoices · Pro</p>
          <h2 id="pay-page-heading" className={styles.sectionTitle}>
            With Pro, a pay page your clients can open from their phone.
          </h2>
          <p className={styles.sectionLead}>
            Every Pro invoice gets its own link. Clients see what they owe, tap Pay, and land in
            your Venmo, Cash App, PayPal or Zelle. No new app for them, no middleman for you.
          </p>
          <ul className={styles.checkList}>
            <li>
              <BadgeCheck aria-hidden="true" size={18} />
              &ldquo;I&apos;ve paid&rdquo; reports, and nothing is marked paid until you confirm
            </li>
            <li>
              <QrCode aria-hidden="true" size={18} />A QR code for every hosted invoice
            </li>
            <li>
              <Check aria-hidden="true" size={18} />
              Follow-up reminders for unpaid invoices
            </li>
          </ul>
          <Link className={styles.textLink} href="/pro">
            See everything in Pro <ArrowRight aria-hidden="true" size={16} />
          </Link>
        </Reveal>
        <Reveal className={styles.phoneStage} variant="scale" as="div">
          <TapToPayDemo />
        </Reveal>
      </div>
    </section>
  );
}

function FeatureList({ items }: { items: readonly string[] }) {
  return (
    <ul className={styles.featureList}>
      {items.map((item) => (
        <li key={item}>
          <Check aria-hidden="true" size={16} strokeWidth={2.25} />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

function PricingSection() {
  const homePricing = getHomeProPricingCopy();
  return (
    <section
      id="pricing"
      className={`${styles.section} ${styles.sectionMist}`}
      aria-labelledby="pricing-heading"
    >
      <div className={styles.container}>
        <Reveal className={styles.sectionIntro} as="div">
          <p className={styles.kicker}>Pricing</p>
          <h2 id="pricing-heading" className={styles.sectionTitle}>
            Start free. Upgrade when it pays for itself.
          </h2>
          <p className={styles.sectionLead}>
            Free invoices stay free. Pro adds the tools that help you collect.
          </p>
        </Reveal>
        <div className={styles.priceGrid}>
          <Reveal as="article" className={styles.priceCard}>
            <p className={styles.planName}>Free</p>
            <p className={styles.priceAmount}>
              $0<span className={styles.pricePeriod}>/no signup</span>
            </p>
            <p className={styles.priceNote}>A polished invoice and an instant PDF.</p>
            <FeatureList items={freeFeatures} />
            <Cta href="/invoice" className={styles.priceCta}>
              Make a free invoice
            </Cta>
          </Reveal>
          <Reveal as="article" className={`${styles.priceCard} ${styles.proCard}`} delay={0.06}>
            <div className={styles.planHead}>
              <p className={styles.planName}>PaidQuick Pro</p>
              <span className={styles.proBadge}>Pro</span>
            </div>
            <p className={styles.priceAmount}>
              {homePricing.amount}
              <span className={styles.pricePeriod}>{homePricing.period}</span>
            </p>
            <p className={styles.priceNote}>
              or <strong>${PRO_YEARLY_PRICE_USD}/year</strong> paid once (save{' '}
              {PRO_YEARLY_SAVINGS_PERCENT}%). No auto-renew.
            </p>
            <FeatureList items={proFeatures} />
            <Cta href="/signup?plan=monthly" variant="outline" className={styles.priceCta}>
              Try Pro free for 7 days
            </Cta>
            <p className={styles.priceFine}>{homePricing.trialLine}</p>
            <HowToLink guide="trial-setup" className={styles.howTo} />
          </Reveal>
        </div>
        <p className={styles.referNote}>
          <Gift aria-hidden="true" size={16} />
          <span>
            <strong>Refer &amp; Earn:</strong> get $2 a month for every contractor you bring to Pro.
            Your friend gets a 14-day free trial. <Link href="/refer">Get your link</Link>
          </span>
        </p>
      </div>
    </section>
  );
}

function FaqSection() {
  const items = getHomeFaqItems();
  return (
    <section id="faq" className={styles.section} aria-labelledby="faq-heading">
      <div className={`${styles.container} ${styles.faqLayout}`}>
        <Reveal className={styles.faqIntro} as="div">
          <p className={styles.kicker}>Questions</p>
          <h2 id="faq-heading" className={styles.sectionTitle}>
            Good to know.
          </h2>
          <p className={styles.sectionLead}>
            Still stuck? The <Link href="/help">help hub</Link> has short walkthroughs.
          </p>
        </Reveal>
        <div className={styles.faqList}>
          {items.map((item, index) => (
            <details className={styles.faqItem} key={item.question} open={index === 0}>
              <summary>
                <span>{item.question}</span>
                <Plus aria-hidden="true" size={18} className={styles.faqIcon} />
              </summary>
              <p>{item.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function CompareTeaser() {
  const rows = [
    { name: 'PaidQuick Pro', price: '$5/mo or $39/yr', highlight: true },
    { name: 'Invoice Simple', price: 'from $6.99/mo (3 invoices/mo)', highlight: false },
    { name: 'Invoice2go', price: 'from $7.99/mo', highlight: false },
    { name: 'Joist', price: 'from $10/mo', highlight: false },
    { name: 'Invoice Fly', price: '$8.99/week or $98.99/yr', highlight: false },
  ];
  return (
    <section className={styles.section} aria-labelledby="compare-heading">
      <div className={`${styles.container} ${styles.compareTeaser}`}>
        <Reveal as="div">
          <p className={styles.kicker}>Compare</p>
          <h2 id="compare-heading" className={styles.sectionTitle}>
            Same tools. A fraction of the price.
          </h2>
          <p className={styles.sectionLead}>
            See how PaidQuick stacks up against the top 5 invoicing apps, with sources for every
            price.
          </p>
          <Link className={styles.textLink} href="/compare">
            See the full comparison <ArrowRight aria-hidden="true" size={16} />
          </Link>
        </Reveal>
        <Reveal as="div" delay={0.06}>
          <ul className={styles.compareList}>
            {rows.map((row) => (
              <li key={row.name} className={row.highlight ? styles.compareHighlight : undefined}>
                <span>{row.name}</span>
                <strong>{row.price}</strong>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}

function AlsoFreeSection() {
  return (
    <section className={styles.sectionTight} aria-label="More free tools">
      <div className={`${styles.container} ${styles.extrasGrid}`}>
        <Reveal as="article" className={styles.extraCard}>
          <p className={styles.kicker}>Also free</p>
          <h3>Budget planner</h3>
          <p>Add what came in and what went out. See what&apos;s left for the month.</p>
          <Link className={styles.textLink} href="/budget">
            Open the budget planner <ArrowRight aria-hidden="true" size={16} />
          </Link>
        </Reveal>
        <Reveal as="article" className={styles.extraCard} delay={0.06}>
          <p className={styles.kicker}>Guides</p>
          <h3>Get paid faster</h3>
          <ul className={styles.guideList}>
            {latestBlogPosts.map((post) => (
              <li key={post.href}>
                <Link href={post.href}>{post.title}</Link>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}

function FinalCta() {
  return (
    <section className={styles.finalCta} aria-labelledby="final-heading">
      <Reveal className={`${styles.container} ${styles.finalInner}`} as="div">
        <h2 id="final-heading" className={styles.finalTitle}>
          Look professional on <em>the very next job.</em>
        </h2>
        <p className={styles.sectionLead}>
          Unlimited free invoices, no signup. Pro when you want estimates, deposits and reminders.
        </p>
        <div className={styles.heroActions}>
          <Cta href="/invoice">Make a free invoice — no signup</Cta>
          <Cta href="/signup?plan=monthly" variant="outline" showArrow={false}>
            Try Pro free for 7 days
          </Cta>
        </div>
        <p className={styles.finalFine}>{PRO_TRIAL_TERMS}</p>
        <p className={styles.finalFine}>
          PaidQuick never processes or holds payments; clients pay through your Venmo, Cash App,
          PayPal, or Zelle account.
        </p>
      </Reveal>
    </section>
  );
}

const footerColumns = [
  {
    title: 'Product',
    links: [
      { href: '/invoice', label: 'Free invoice' },
      { href: '/invoice-templates', label: 'Invoice templates' },
      { href: '/pro', label: 'PaidQuick Pro' },
      { href: '/compare', label: 'Compare' },
      { href: '/budget', label: 'Budget planner' },
      { href: '/refer', label: 'Refer & Earn' },
    ],
  },
  {
    title: 'Estimate templates',
    links: [
      { href: '/estimate-template/lawn-care', label: 'Lawn care estimates' },
      { href: '/estimate-template/pressure-washing', label: 'Pressure washing estimates' },
      { href: '/estimate-template/painting', label: 'Painting estimates' },
      { href: '/estimate-template/cleaning', label: 'Cleaning estimates' },
    ],
  },
  {
    title: 'Resources',
    links: [
      { href: '/blog', label: 'Blog' },
      { href: '/help', label: 'Help' },
      { href: '/contact', label: 'Contact' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { href: '/privacy', label: 'Privacy' },
      { href: '/terms', label: 'Terms' },
    ],
  },
] as const;

function HomeFooter() {
  return (
    <footer className={styles.footer}>
      <div className={`${styles.container} ${styles.footerInner}`}>
        <div className={styles.footerBrand}>
          <Logo />
          <p>Estimates, invoices and a clearer view of your money.</p>
          <Link href="/es" hrefLang="es" lang="es" className={styles.footerLang}>
            <Languages aria-hidden="true" size={16} />
            Español
          </Link>
        </div>
        <nav className={styles.footerColumns} aria-label="Footer links">
          {footerColumns.map((column) => (
            <div key={column.title}>
              <h2>{column.title}</h2>
              <ul>
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href}>{link.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
      <div className={`${styles.container} ${styles.footerBase}`}>
        <span>PaidQuick never processes or holds client payments.</span>
        <PrivacyChoicesLink className={styles.footerPrivacy} />
      </div>
    </footer>
  );
}

export function PaidQuickFirstPaint() {
  return (
    <div className={styles.page}>
      <PaidQuickHomeHeader staticAccountLinks />
      <main>
        {/* Loading fallback: no second <h1> while the real page streams in. */}
        <HomeHero titleTag="p" />
      </main>
    </div>
  );
}

export function PaidQuickHome() {
  const trialFaqAnswer = getTrialFaqAnswer();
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
                text: 'Yes. Make unlimited free invoices with no signup and download the PDF instantly. No account or email needed.',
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
      <PaidQuickHomeHeader />
      <main>
        <HomeHero />
        <FounderSection />
        <VideoSection />
        <TestimonialsSection id="customer-stories" countSlot={<PublicInvoiceCountBadge />} />
        <TrustStrip />
        <TemplateGallery />
        <StepsSection />
        <PhoneSection />
        <CompareTeaser />
        <PricingSection />
        <FaqSection />
        <AlsoFreeSection />
        <FinalCta />
      </main>
      <HomeFooter />
    </div>
  );
}
