// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  getInvoiceUsageReport: vi.fn(),
  getSignupReport: vi.fn(),
  getMarketingContactExport: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('next/headers', () => ({ headers: vi.fn(async () => new Headers()) }));
vi.mock('@/lib/auth', () => ({ auth: { api: { getSession: mocks.getSession } } }));
vi.mock('@/lib/business/invoice-usage-report', () => ({
  getInvoiceUsageReport: mocks.getInvoiceUsageReport,
}));
vi.mock('@/lib/business/signup-report', () => ({ getSignupReport: mocks.getSignupReport }));
vi.mock('@/lib/business/marketing-contact-export', () => ({
  getMarketingContactExport: mocks.getMarketingContactExport,
}));

import { GET as getInvoiceUsage } from '@/app/api/admin/invoice-usage/route';
import { GET as getMarketingContacts } from '@/app/api/admin/marketing-contacts/route';
import { GET as getSignupReport } from '@/app/api/admin/signup-report/route';

describe('admin report authorization', () => {
  beforeEach(() => {
    mocks.getSession.mockReset();
    mocks.getInvoiceUsageReport.mockReset();
    mocks.getSignupReport.mockReset();
    mocks.getMarketingContactExport.mockReset();
  });

  it('keeps both reports unauthorized without a session', async () => {
    mocks.getSession.mockResolvedValue(null);

    const invoiceResponse = await getInvoiceUsage();
    const signupResponse = await getSignupReport(
      new Request('https://paidquick.test/api/admin/signup-report'),
    );

    expect(invoiceResponse.status).toBe(401);
    expect(signupResponse.status).toBe(401);
    expect(mocks.getInvoiceUsageReport).not.toHaveBeenCalled();
    expect(mocks.getSignupReport).not.toHaveBeenCalled();
    const csvResponse = await getMarketingContacts(
      new Request('https://paidquick.test/api/admin/marketing-contacts'),
    );
    expect(csvResponse.status).toBe(401);
    expect(mocks.getMarketingContactExport).not.toHaveBeenCalled();
  });

  it('keeps both reports forbidden for signed-in non-admins', async () => {
    mocks.getSession.mockResolvedValue({ user: { role: 'user' } });

    const invoiceResponse = await getInvoiceUsage();
    const signupResponse = await getSignupReport(
      new Request('https://paidquick.test/api/admin/signup-report'),
    );

    expect(invoiceResponse.status).toBe(403);
    expect(signupResponse.status).toBe(403);
    expect(mocks.getInvoiceUsageReport).not.toHaveBeenCalled();
    expect(mocks.getSignupReport).not.toHaveBeenCalled();
    const csvResponse = await getMarketingContacts(
      new Request('https://paidquick.test/api/admin/marketing-contacts'),
    );
    expect(csvResponse.status).toBe(403);
    expect(mocks.getMarketingContactExport).not.toHaveBeenCalled();
  });
});
