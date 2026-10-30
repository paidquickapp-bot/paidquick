// @polsia:user-owned — compact links to the PaidQuick how-to guides.

import Link from 'next/link';

export type HowToGuideId =
  | 'free-invoice'
  | 'trial-setup'
  | 'estimates-deposits'
  | 'invoices-reminders';

const guideNames: Record<HowToGuideId, string> = {
  'free-invoice': 'making a free invoice',
  'trial-setup': 'starting the 7-day free trial and setting up',
  'estimates-deposits': 'sending an estimate and collecting a deposit',
  'invoices-reminders': 'sending invoices, reminders, and getting paid',
};

export function HowToLink({ guide, className = '' }: { guide: HowToGuideId; className?: string }) {
  return (
    <Link
      href={`/help#${guide}`}
      aria-label={`Click here to see how: ${guideNames[guide]}`}
      className={`inline-flex min-h-8 items-center rounded-sm text-sm font-semibold text-accent-foreground underline decoration-current/40 underline-offset-4 transition-colors hover:decoration-current focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${className}`}
    >
      Click here to see how
    </Link>
  );
}
