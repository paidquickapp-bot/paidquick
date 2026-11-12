// @polsia:user-owned — Spanish Pro dashboard: nav, estimates editor and payment actions render in Spanish.
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => ({
  usePathname: () => '/dashboard/estimates',
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
}));
vi.mock('@/lib/auth-client', () => ({
  useSession: () => ({ data: null, isPending: false }),
}));
vi.mock('@/lib/api-client', () => ({ apiFetch: vi.fn(() => new Promise(() => {})) }));

import { DashboardNav } from '@/components/custom/dashboard/dashboard-nav';
import { DocumentLanguageSelect } from '@/components/custom/document-language-select';
import { PaymentReportConfirmation } from '@/components/custom/payment-report-confirmation';
import { PaymentsPageIntro } from '@/components/custom/payments-workspace';
import { UiLanguageProvider } from '@/components/custom/ui-language';

function render(language: 'en' | 'es') {
  return renderToStaticMarkup(
    <UiLanguageProvider initialLanguage={language}>
      <DashboardNav />
      <PaymentsPageIntro />
      <PaymentReportConfirmation invoiceId="inv_1" reportId="rep_1" onReviewed={() => {}} />
      <DocumentLanguageSelect id="lang" value="en" onChange={() => {}} />
    </UiLanguageProvider>,
  );
}

describe('Spanish Pro dashboard', () => {
  it('renders nav, money owed heading and payment report actions in Spanish', () => {
    const html = render('es');
    expect(html).toContain('Cotizaciones');
    expect(html).toContain('Configuración');
    expect(html).toContain('Quién todavía te debe');
    expect(html).toContain('Confirmar pago');
    expect(html).toContain('Rechazar');
    expect(html).toContain('Haz clic aquí para ver cómo');
    expect(html).toContain('Idioma del documento para el cliente');
    expect(html).not.toContain('Money owed');
    expect(html).not.toContain('Your workspace stays in English');
  });

  it('keeps English when the UI language is English', () => {
    const html = render('en');
    expect(html).toContain('Estimates');
    expect(html).toContain('Money owed');
    expect(html).toContain('Confirm payment');
  });
});
