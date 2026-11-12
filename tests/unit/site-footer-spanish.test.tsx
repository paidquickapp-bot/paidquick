// @polsia:user-owned — /es pages get a Spanish footer and an in-footer "Privacy choices" link.
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { SiteFooter } from '@/components/custom/site-nav';

const route = vi.hoisted(() => ({ pathname: '/es' }));

vi.mock('next/navigation', () => ({ usePathname: () => route.pathname }));
vi.mock('@/lib/auth-client', () => ({ useSession: () => ({ data: null }) }));

describe('SiteFooter language', () => {
  it('renders Spanish on /es pages', () => {
    route.pathname = '/es/para/limpieza';
    const html = renderToStaticMarkup(<SiteFooter />);
    expect(html).toContain('Cotizaciones, facturas y una vista más clara de tu dinero.');
    expect(html).toContain('Para tu oficio');
    expect(html).toContain('href="/es/cliente-no-paga"');
    expect(html).toContain('Política de privacidad');
    expect(html).toContain('Opciones de privacidad');
    expect(html).toContain('PaidQuick nunca procesa ni guarda los pagos de tus clientes.');
    expect(html).not.toContain('Invoice guide');
    expect(html).not.toContain('Terms of Service');
  });

  it('stays English elsewhere and also offers Privacy choices', () => {
    route.pathname = '/blog';
    const html = renderToStaticMarkup(<SiteFooter />);
    expect(html).toContain('Estimates, invoices and a clearer view of your money.');
    expect(html).toContain('Privacy choices');
    expect(html).not.toContain('Para tu oficio');
  });
});
