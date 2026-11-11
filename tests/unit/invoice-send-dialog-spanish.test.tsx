// Spanish UI: the "Email invoice" button and the saved-client picker are translated.
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/auth-client', () => ({
  useSession: () => ({ data: null, isPending: false }),
}));
vi.mock('@/lib/api-client', () => ({ apiFetch: vi.fn(() => new Promise(() => {})) }));

import { InvoiceSendDialog } from '@/components/custom/invoice-send-dialog';
import { SavedClientPicker } from '@/components/custom/saved-client-picker';
import { UiLanguageProvider } from '@/components/custom/ui-language';
import { DEFAULT_INVOICE_EDITOR_OPTIONS, type InvoiceDraft } from '@/lib/business/invoice';

const draft: InvoiceDraft = {
  businessName: 'QA Painting',
  businessContact: '',
  businessAddress: '',
  clientName: 'QA Client',
  clientContact: '',
  clientAddress: '',
  invoiceNumber: 'INV-1',
  issueDate: '2026-11-11',
  dueDate: '2026-11-25',
  taxRate: '0',
  notes: '',
  lineItems: [{ id: 'line-1', description: 'Paint', quantity: '1', rate: '100' }],
};

function render(language: 'en' | 'es') {
  return renderToStaticMarkup(
    <UiLanguageProvider initialLanguage={language}>
      <InvoiceSendDialog
        draft={draft}
        template="classic"
        options={DEFAULT_INVOICE_EDITOR_OPTIONS}
        paymentTermsDays={14}
        paymentRequest={null}
        savedClientId={null}
        language={language}
        onRecipientChange={() => {}}
        onValidate={() => true}
        onInvoiceNumberAssigned={() => {}}
      />
      <SavedClientPicker id="client" clientName="" selectedClientId="" onSelect={() => {}} />
    </UiLanguageProvider>,
  );
}

describe('send dialog and saved-client picker language', () => {
  it('shows Spanish labels in the Spanish UI', () => {
    const markup = render('es');
    expect(markup).toContain('Enviar factura por correo');
    expect(markup).toContain('Cliente guardado');
    expect(markup).toContain('Escribir el destinatario a mano');
    expect(markup).not.toContain('Email invoice');
    expect(markup).not.toContain('Saved client');
  });

  it('keeps English labels in the English UI', () => {
    const markup = render('en');
    expect(markup).toContain('Email invoice');
    expect(markup).toContain('Saved client');
    expect(markup).toContain('Enter a recipient manually');
  });
});
