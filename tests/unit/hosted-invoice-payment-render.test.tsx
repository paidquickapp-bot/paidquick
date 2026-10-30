// @polsia:user-owned — hosted-invoice payment copy and destination rendering coverage.

import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { apiFetch } = vi.hoisted(() => ({ apiFetch: vi.fn() }));

vi.mock('@/lib/api-client', () => ({ apiFetch }));
vi.mock('@/components/custom/hosted-invoice.module.css', () => ({ default: {} }));
vi.mock('next/image', () => ({ default: () => null }));
vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock('@/components/custom/invoice-qr-code', () => ({ InvoiceQrCode: () => null }));
vi.mock('@/components/custom/payment-provider-logo', () => ({
  getPaymentProviderStyle: () => undefined,
  PaymentProviderLogo: ({ label }: { label: string }) => <span>{label}</span>,
}));
vi.mock('@/components/custom/pdf-download-button', () => ({
  PdfDownloadButton: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
vi.mock('@/components/ui/button', () => ({
  Button: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
vi.mock('@/components/ui/textarea', () => ({
  Textarea: (props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea {...props} />,
}));
vi.mock('lucide-react', () => {
  const Icon = () => null;
  return {
    AlertCircle: Icon,
    CalendarDays: Icon,
    CheckCircle2: Icon,
    ExternalLink: Icon,
    FileText: Icon,
    LoaderCircle: Icon,
  };
});

import { HostedInvoice } from '@/components/custom/hosted-invoice';

const hostedInvoice = {
  id: 'invoice-1',
  hostedUrl: 'https://www.paidquickapp.com/invoice/token',
  qr: {
    value: 'https://www.paidquickapp.com/invoice/token',
    label: 'Scan to open this invoice and choose a payment option.',
  },
  fileName: 'paidquick-invoice-INV-001.pdf',
  senderName: 'PaidQuick Studio',
  clientName: 'Client Co.',
  invoiceNumber: 'INV-001',
  issueDate: '2026-10-01',
  dueDate: '2026-10-31',
  paymentTermsLabel: 'Net 30',
  totalCents: 43400,
  lateFeeCents: 0,
  estimateDepositPaidCents: 5000,
  currency: 'USD' as const,
  status: 'sent' as const,
  documentSpec: {
    title: 'Invoice',
    meta: [],
    lineItems: [{ description: 'Consulting', quantity: 1, unitAmountCents: 43400 }],
    totalCents: 43400,
    notes: '',
  },
  payments: {
    summary: {
      totalCents: 43400,
      paidCents: 5000,
      remainingCents: 38400,
      pendingCents: 0,
      reportedCents: 0,
      status: 'unpaid' as const,
    },
    methods: [
      {
        key: 'cashApp' as const,
        label: 'Cash App',
        value: '$wallis35',
        actionUrl: 'https://cash.app/$wallis35/434',
        prefillNote: 'Opens Cash App with the invoice amount filled in.',
      },
    ],
    report: null,
  },
};

describe('hosted invoice Cash App payment surface', () => {
  let container: HTMLDivElement;
  let root: ReturnType<typeof createRoot>;

  beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    apiFetch.mockReset().mockResolvedValue(hostedInvoice);
    container = document.createElement('div');
    document.body.append(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
    vi.unstubAllGlobals();
  });

  it('renders the exact explanation and keeps the hosted destination action', async () => {
    await act(async () => root.render(<HostedInvoice token="token" />));
    await act(async () => Promise.resolve());

    expect(container.textContent).toContain('Opens Cash App with the invoice amount filled in.');
    expect(container.textContent).toContain('Invoice total');
    expect(container.textContent).toContain('Deposit already paid: $50.00');
    expect(container.textContent).toContain('$50.00 paid to date');
    expect(container.textContent).toContain('$384.00 remaining due');
    expect(container.textContent).not.toContain('Draft');
    expect(container.querySelector('a')?.getAttribute('href')).toBe(
      'https://cash.app/$wallis35/434',
    );
  });
});
