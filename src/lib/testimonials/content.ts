// @polsia:user-owned — testimonials content AND its shape. Edit the quotes, the
// authors, the heading and the CTA below. You may also EXTEND these types (e.g.
// add a `logoUrl` or a `featured` flag) to support a richer layout — nothing in
// this module is sealed, so the shape is yours. This is your content file.
//
// ONE RULE: never invent a testimonial. Every quote, name, role and company must
// come from the customer. If you have no real quotes yet, leave the `placeholder-*`
// items below exactly as they are — an obviously unfinished section is fine, a
// convincing fake one is a legal exposure (FTC 16 CFR Part 465, EU Omnibus).

/** Star count shown on a card. Constrained so an out-of-range value is a type error. */
export type TestimonialRating = 1 | 2 | 3 | 4 | 5;

/** One testimonial card. */
export interface TestimonialItem {
  /** Stable identifier used as the React key. Keep it unique. */
  id: string;
  /** The quote itself. Plain text — keep it short enough to read in a card. */
  quote: string;
  /** Who said it. */
  authorName: string;
  /** Job title, e.g. 'Head of Ops'. Omit if unknown. */
  authorRole?: string;
  /** Where they work. Omit if unknown. */
  authorCompany?: string;
  /**
   * The customer's trade, e.g. 'Lawn care'. Shown next to the first name. Fill it in ONLY with
   * what the customer told you; omit it if unknown — the card then shows the name alone.
   */
  authorTrade?: string;
  /** The customer's city, e.g. 'San Antonio, TX'. Same rule: only if the customer gave it. */
  authorCity?: string;
  /**
   * Avatar image URL. Rendered through the shadcn <AvatarImage> (a plain <img>),
   * so a REMOTE url needs no `images.remotePatterns` entry in next.config.ts.
   * Omit it and the card falls back to the author's initials.
   */
  avatarUrl?: string;
  /**
   * Optional star rating shown above the quote. The union is deliberate: an
   * out-of-range number would render silently wrong. This is DISPLAY ONLY — this
   * module deliberately emits no Review/AggregateRating structured data (see
   * AGENT.md: self-serving reviews are ineligible for star rich results).
   */
  rating?: TestimonialRating;
  /** Link to the original review/tweet/case study. Renders as a source link. */
  sourceUrl?: string;
  /** Exact phrases to emphasize in the approved quote. */
  boldPhrases?: readonly string[];
}

/** Call-to-action under the testimonials. Set the content's `cta` to null to hide it. */
export interface TestimonialsCta {
  label: string;
  href: string;
}

export interface TestimonialsContent {
  /** Section heading. Rendered as an <h2> — the page keeps its own <h1>. */
  title: string;
  /** Optional intro paragraph under the heading. */
  intro?: string;
  /** The testimonial cards, in display order. */
  items: TestimonialItem[];
  /** The CTA under the grid, or `null` for a quotes-only section. */
  cta: TestimonialsCta | null;
}

export const testimonialsContent: TestimonialsContent = {
  title: 'Less chasing. More control.',
  intro: 'Hear how customers keep their work and payments organized.',
  items: [
    {
      id: 'james',
      quote:
        'I love PaidQuick. I can send estimates, collect deposits, receive payments, and track everything in one place.',
      authorName: 'James',
      boldPhrases: ['send estimates, collect deposits, receive payments'],
    },
    {
      id: 'tedra',
      quote:
        'Before PaidQuick, it was hard to keep track of what clients owed me and manage payments. Now I can send invoices and keep everything organized in one place.',
      authorName: 'Tedra',
      boldPhrases: ['send invoices and keep everything organized'],
    },
    {
      id: 'troy',
      quote:
        'I used to struggle to track multiple invoices and see how much I received each week or month. PaidQuick helps me keep track of both.',
      authorName: 'Troy',
      boldPhrases: ['keep track of both'],
    },
  ],
  cta: null,
};
