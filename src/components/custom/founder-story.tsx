// @polsia:user-owned — "Why I built PaidQuick" founder block for / and /es (text approved by William, Nov 14, 2026).
import Image from 'next/image';
import { cn } from '@/lib/utils';

export type FounderStoryLanguage = 'en' | 'es';

/** William's approved wording, word for word. Split into short paragraphs so each stays ≤3 lines on a phone. */
export const FOUNDER_STORY_COPY = {
  en: {
    heading: 'Why I built PaidQuick',
    name: 'William Wallace, founder',
    photoAlt: 'William Wallace, founder of PaidQuick',
    paragraphs: [
      'I hire painters, handymen and lawn care crews for my properties.',
      'I kept losing track of estimates, change orders, deposits and who still owed what.',
      'So I built PaidQuick to keep both sides in one place, and the invoice is free.',
    ],
  },
  es: {
    heading: 'Por qué creé PaidQuick',
    name: 'William Wallace, fundador',
    photoAlt: 'William Wallace, fundador de PaidQuick',
    paragraphs: [
      'Contrato pintores, handymen y cuadrillas de jardinería para mis propiedades.',
      'Perdía la cuenta de los presupuestos, las órdenes de cambio, los depósitos y quién todavía debía qué.',
      'Por eso creé PaidQuick, para tener ambos lados en un solo lugar, y la factura es gratis.',
    ],
  },
} as const satisfies Record<
  FounderStoryLanguage,
  { heading: string; name: string; photoAlt: string; paragraphs: readonly string[] }
>;

export const FOUNDER_PHOTO_SRC = '/assets/founder/william-wallace-founder.webp';

/** Compact founder note placed directly under the main call to action. Server component, no JS. */
export function FounderStory({
  language,
  className,
}: {
  language: FounderStoryLanguage;
  className?: string;
}) {
  const copy = FOUNDER_STORY_COPY[language];
  const headingId = `founder-story-${language}`;
  return (
    <section
      aria-labelledby={headingId}
      lang={language}
      className={cn(
        'mx-auto w-full max-w-[44rem] rounded-[20px] border bg-card p-5 shadow-[var(--pq-shadow-sm)] sm:p-6',
        className,
      )}
      data-paidquick-section="founder-story"
    >
      <div className="flex items-center gap-3">
        <Image
          src={FOUNDER_PHOTO_SRC}
          alt={copy.photoAlt}
          width={56}
          height={56}
          sizes="56px"
          className="size-12 shrink-0 rounded-full object-cover sm:size-14"
        />
        <div className="min-w-0">
          <h2
            id={headingId}
            className="text-[1.0625rem] font-semibold leading-6 tracking-tight text-foreground"
          >
            {copy.heading}
          </h2>
          <p className="text-sm leading-5 text-muted-foreground">{copy.name}</p>
        </div>
      </div>
      <div className="mt-3 flex flex-col gap-2 text-[0.9375rem] leading-6 text-muted-foreground">
        {copy.paragraphs.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
    </section>
  );
}
