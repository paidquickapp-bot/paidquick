// @polsia:user-owned — free "customer not paying" kit (English).
import type { Metadata } from 'next';
import { NotPaidKit } from '@/components/custom/not-paid-kit';
import { ArticleStructuredData } from '@/components/custom/seo/structured-data';
import { seoMetadata } from '@/lib/seo';

const title = 'Customer not paying? Steps, letter templates and lien basics';
const description =
  'A free step-by-step plan for contractors and freelancers when a customer won’t pay: reminders, a payment plan, a final demand letter, a notice of intent to lien and mechanic’s lien basics. General information, not legal advice.';
const path = '/help/customer-not-paying';

export const metadata: Metadata = seoMetadata({
  title,
  description,
  path,
  type: 'article',
  languages: { en: '/help/customer-not-paying', es: '/es/cliente-no-paga' },
});

export default function CustomerNotPayingPage() {
  return (
    <>
      <ArticleStructuredData headline={title} description={description} path={path} />
      <NotPaidKit lang="en" />
    </>
  );
}
