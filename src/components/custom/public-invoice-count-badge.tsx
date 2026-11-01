// @polsia:user-owned — server-rendered live "invoices made" count (cached hourly, fail-safe).
import { Suspense } from 'react';
import { InvoiceCountBadge } from '@/components/custom/testimonials-section';
import { getPublicInvoiceCount } from '@/lib/business/public-invoice-count';

async function InvoiceCount({ language }: { language: 'en' | 'es' }) {
  const count = await getPublicInvoiceCount();
  return <InvoiceCountBadge count={count} language={language} />;
}

/**
 * Streams in after the surrounding page, so a slow or failing database never delays or breaks it.
 * Renders nothing on error or while the count is under the display minimum.
 */
export function PublicInvoiceCountBadge({ language = 'en' }: { language?: 'en' | 'es' }) {
  return (
    <Suspense fallback={null}>
      <InvoiceCount language={language} />
    </Suspense>
  );
}
