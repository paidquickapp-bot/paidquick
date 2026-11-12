// @polsia:user-owned — kit gratis "el cliente no paga" (español).
import type { Metadata } from 'next';
import { NotPaidKit } from '@/components/custom/not-paid-kit';
import { ArticleStructuredData } from '@/components/custom/seo/structured-data';
import { seoMetadata } from '@/lib/seo';

const title = '¿El cliente no te paga? Pasos, cartas modelo y gravámenes';
const description =
  'Un plan gratis paso a paso para contratistas cuando un cliente no paga: recordatorios, plan de pagos, carta de exigencia final, aviso de intención de gravamen y lo básico del mechanic’s lien. Información general, no asesoría legal.';
const path = '/es/cliente-no-paga';

export const metadata: Metadata = seoMetadata({
  title,
  description,
  path,
  type: 'article',
  languages: { en: '/help/customer-not-paying', es: '/es/cliente-no-paga' },
  locale: 'es_US',
});

export default function ClienteNoPagaPage() {
  return (
    <>
      <ArticleStructuredData headline={title} description={description} path={path} />
      <NotPaidKit lang="es" />
    </>
  );
}
