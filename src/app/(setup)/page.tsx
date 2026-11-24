// @polsia:user-owned — the user-owned PaidQuick homepage.
import type { Metadata } from 'next';
import { PaidQuickHome } from '@/components/custom/paidquick-home';
import { homeLanguageAlternates, seoMetadata } from '@/lib/seo';

const homeTitle = 'PaidQuick – Free Invoices & Estimates for Contractors and Service Pros';
const homeDescription =
  'Free invoices for contractors, cleaners, painters and handymen. Add Venmo, Cash App, PayPal or Zelle, in English or Spanish. No signup. Estimates and deposits with Pro.';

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
