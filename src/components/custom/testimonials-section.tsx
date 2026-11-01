// @polsia:user-owned — testimonials strip. Edit the quotes in src/lib/testimonials/content.ts.
//
// Renders ONLY what is in that file: first name, plus trade and city when the owner filled them in.
// No ratings, cities or trades are ever added here. No hooks, so it renders on the server for the
// homepage and inside the /pro client island alike.
import { Quote } from 'lucide-react';
import type { ReactNode } from 'react';
import {
  formatPublicInvoiceCount,
  publicInvoiceCountToShow,
} from '@/lib/business/invoice-count-display';
import type { TestimonialItem, TestimonialsContent } from '@/lib/testimonials/content';
import { testimonialsContent } from '@/lib/testimonials/content';
import { splitQuoteByPhrases, testimonialAttribution } from '@/lib/testimonials/quote-parts';
import { cn } from '@/lib/utils';
import styles from './testimonials-section.module.css';

function TestimonialCard({ item }: { item: TestimonialItem }) {
  const attribution = testimonialAttribution(item);
  const parts = splitQuoteByPhrases(item.quote, item.boldPhrases);
  return (
    <li className={styles.card}>
      <figure className={styles.figure}>
        <Quote aria-hidden="true" className={styles.quoteMark} size={22} strokeWidth={2.25} />
        <blockquote className={styles.quote}>
          <p>
            “
            {parts.map((part, index) =>
              part.bold ? (
                // biome-ignore lint/suspicious/noArrayIndexKey: parts are a fixed split of a constant quote.
                <strong key={index}>{part.text}</strong>
              ) : (
                part.text
              ),
            )}
            ”
          </p>
        </blockquote>
        <figcaption className={styles.caption}>
          <span className={styles.avatar} aria-hidden="true">
            {item.authorName.charAt(0)}
          </span>
          <span className={styles.who}>
            <strong>{item.authorName}</strong>
            {attribution ? <span>{attribution}</span> : null}
          </span>
        </figcaption>
      </figure>
    </li>
  );
}

/** "● 2,431 invoices made with PaidQuick" — renders nothing under the display minimum. */
export function InvoiceCountBadge({
  count,
  language = 'en',
}: {
  count: number | null | undefined;
  language?: 'en' | 'es';
}) {
  const shown = publicInvoiceCountToShow(count);
  if (shown === null) return null;
  const formatted = formatPublicInvoiceCount(shown, language);
  return (
    <p className={styles.count}>
      <span className={styles.countDot} aria-hidden="true" />
      <strong>{formatted}</strong>{' '}
      {language === 'es' ? 'facturas hechas con PaidQuick' : 'invoices made with PaidQuick'}
    </p>
  );
}

export function TestimonialsSection({
  content = testimonialsContent,
  className,
  id = 'testimonials',
  countSlot,
  kicker = 'From PaidQuick users',
}: {
  /** Defaults to src/lib/testimonials/content.ts. */
  content?: TestimonialsContent;
  className?: string;
  /** Anchor id. Give a SECOND instance its own id — DOM ids must stay unique. */
  id?: string;
  /** Optional live proof under the heading, e.g. <InvoiceCountBadge />. */
  countSlot?: ReactNode;
  kicker?: string;
}) {
  if (content.items.length === 0) return null;
  const headingId = `${id}-heading`;

  return (
    <section id={id} className={cn(styles.strip, className)} aria-labelledby={headingId}>
      <div className={styles.inner}>
        <div className={styles.head}>
          <p className={styles.kicker}>{kicker}</p>
          <h2 id={headingId} className={styles.title}>
            {content.title}
          </h2>
          {countSlot}
        </div>
        <ul className={styles.cards}>
          {content.items.map((item) => (
            <TestimonialCard key={item.id} item={item} />
          ))}
        </ul>
      </div>
    </section>
  );
}
