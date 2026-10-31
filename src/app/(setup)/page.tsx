// @polsia:user-owned — the user-owned PaidQuick homepage.
import type { Metadata } from 'next';
import { PaidQuickHome } from '@/components/custom/paidquick-home';
import { homeLanguageAlternates, seoMetadata } from '@/lib/seo';

const homeTitle = 'PaidQuick – Estimates, Deposits & Invoices for Freelancers';
const homeDescription =
  'Create clear estimates, request deposits, and send invoices for your freelance work with PaidQuick.';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = seoMetadata({
  title: homeTitle,
  description: homeDescription,
  path: '/',
  image: '/sample-invoice-og.png?v=2',
  languages: homeLanguageAlternates,
});

export default function HomePage() {
  return <PaidQuickHome />;
}
