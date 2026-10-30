// @polsia:user-owned — testimonials display. Restyle this freely: change the grid,
// the card, the classes, swap it for a marquee or a single hero quote. Nothing in
// this module is sealed. It is a SECTION, not a page — import it and render
// <TestimonialsSection /> wherever the brief wants social proof (usually the
// landing page). Edit the quotes in src/lib/testimonials/content.ts.
//
// This is a Server Component on purpose: the quotes render on the server. Client
// descendants, including Avatar, still require JavaScript for hydration. Only add
// 'use client' if you introduce real interactivity (a carousel, a filter).
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import type { TestimonialItem, TestimonialsContent } from '@/lib/testimonials/content';
import { testimonialsContent } from '@/lib/testimonials/content';
import { cn } from '@/lib/utils';
import styles from './paidquick-home.module.css';

function TestimonialCard({ item }: { item: TestimonialItem }) {
  const quoteParts = item.boldPhrases?.length
    ? item.boldPhrases.reduce<Array<{ text: string; bold: boolean; key: string }>>(
        (parts, phrase) => {
          const current = parts.at(-1);
          const searchFrom = current?.bold ? item.quote.length : 0;
          const start = item.quote.indexOf(phrase, searchFrom);
          if (start < 0) return parts;
          const before = current?.bold ? '' : item.quote.slice(searchFrom, start);
          if (before) parts.push({ text: before, bold: false, key: `${item.id}-${start}-before` });
          parts.push({ text: phrase, bold: true, key: `${item.id}-${start}-bold` });
          return parts;
        },
        [],
      )
    : [{ text: item.quote, bold: false, key: `${item.id}-quote` }];

  const renderedQuote = quoteParts.length
    ? quoteParts
        .map((part) => (part.bold ? <strong key={part.key}>{part.text}</strong> : part.text))
        .concat(
          quoteParts.at(-1)?.bold
            ? item.quote.slice(
                item.quote.lastIndexOf(quoteParts.at(-1)?.text ?? '') +
                  (quoteParts.at(-1)?.text.length ?? 0),
              )
            : '',
        )
    : item.quote;

  return (
    <Card className={cn(styles.storyCard, 'flex h-full flex-col')}>
      <CardContent className={cn(styles.storyCardContent, 'flex flex-1 flex-col gap-3 pt-6')}>
        <blockquote className={cn(styles.storyQuote, 'text-pretty leading-relaxed')}>
          {renderedQuote}”
        </blockquote>
        {item.sourceUrl ? (
          <Link
            href={item.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Read ${item.authorName}'s full review (opens in a new tab)`}
            className="text-sm text-muted-foreground underline underline-offset-4"
          >
            Read the full review
          </Link>
        ) : null}
      </CardContent>
      <CardFooter className={cn(styles.storyCardFooter, 'gap-3')}>
        <span
          className={cn(styles.storyAvatar, 'grid size-10 place-items-center rounded-full')}
          aria-hidden="true"
        >
          {item.authorName.charAt(0)}
        </span>
        <span className={cn(styles.storyAuthor, 'font-medium leading-tight')}>
          {item.authorName}
        </span>
      </CardFooter>
    </Card>
  );
}

export function TestimonialsSection({
  content = testimonialsContent,
  className,
  id = 'testimonials',
}: {
  /** Defaults to src/lib/testimonials/content.ts. Pass your own to reuse the section. */
  content?: TestimonialsContent;
  className?: string;
  /** Anchor id. Give a SECOND instance its own id — DOM ids must stay unique. */
  id?: string;
}) {
  if (content.items.length === 0) {
    return null;
  }

  const headingId = `${id}-heading`;

  return (
    <section
      id={id}
      className={cn('mx-auto w-full max-w-5xl px-6 py-16', className)}
      aria-labelledby={headingId}
    >
      <div className="flex flex-col gap-3">
        <p className={styles.storyEyebrow}>PaidQuick CUSTOMER STORIES</p>
        <h2
          id={headingId}
          className={cn(styles.storyHeading, 'font-display text-2xl font-semibold tracking-tight')}
        >
          {content.title}
        </h2>
        {content.intro ? (
          <p className={cn(styles.storyIntro, 'text-muted-foreground')}>{content.intro}</p>
        ) : null}
      </div>

      <div className={cn(styles.storyGrid, 'mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3')}>
        {content.items.map((item) => (
          <TestimonialCard key={item.id} item={item} />
        ))}
      </div>

      {content.cta ? (
        <div className="mt-8 flex justify-center">
          <Button asChild>
            <Link href={content.cta.href}>{content.cta.label}</Link>
          </Button>
        </div>
      ) : null}
    </section>
  );
}
