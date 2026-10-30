// @polsia:user-owned — delayed checkout confirmation page.

import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ProSuccess } from '@/components/custom/pro-success';
import { seoMetadata } from '@/lib/seo';

export const metadata: Metadata = seoMetadata({
  title: 'Confirming your PaidQuick Pro plan',
  description: 'Confirming your PaidQuick Pro plan and account access.',
  path: '/pro/success',
  noindex: true,
});

export default function ProSuccessPage() {
  return (
    <main className="min-h-dvh bg-[var(--background)] px-4 py-12 sm:px-6 sm:py-16">
      <Suspense
        fallback={
          <p className="mx-auto max-w-2xl py-24 text-center text-muted-foreground">
            Confirming your PaidQuick Pro checkout…
          </p>
        }
      >
        <ProSuccess />
      </Suspense>
    </main>
  );
}
