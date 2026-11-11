// @polsia:user-owned — customer-facing invoice and estimate localization.
import type { DocumentLanguage } from '@/lib/contracts/document-language';
import { readInvoiceLayout } from '@/lib/pdf/invoice-layout';
import type { DocumentSpec } from '@/lib/pdf/schema';

export type CustomerDocumentKind = 'invoice' | 'estimate';

export function formatCustomerDocumentDate(value: string, language: DocumentLanguage): string {
  if (language === 'en' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const year = value.slice(0, 4);
  const month = value.slice(5, 7);
  const day = value.slice(8, 10);
  return `${month}/${day}/${year}`;
}

/**
 * Long, human-friendly date for customer-facing web pages: "15 de noviembre de 2026" (es-US)
 * or "Nov 15, 2026" (en-US). Non-ISO values are returned unchanged.
 */
export function formatCustomerDisplayDate(value: string, language: DocumentLanguage): string {
  if (!/^\d{4}-\d{2}-\d{2}/.test(value)) return value;
  const parsed = new Date(`${value.slice(0, 10)}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime())) return value;
  return new Intl.DateTimeFormat(language === 'es' ? 'es-US' : 'en-US', {
    dateStyle: language === 'es' ? 'long' : 'medium',
    timeZone: 'UTC',
  }).format(parsed);
}

function spanishPaymentTerms(value: string): string {
  if (value === 'Due on receipt') return 'Vencimiento al recibir';
  if (value === 'Net 7') return 'Neto a 7 días';
  if (value === 'Net 15') return 'Neto a 15 días';
  if (value === 'Net 30') return 'Neto a 30 días';
  const custom = /^Custom — (\d+) days$/.exec(value);
  return custom ? `Personalizado — ${custom[1]} días` : value;
}

function spanishTitle(value: string, kind: CustomerDocumentKind): string {
  if (kind === 'invoice') {
    if (value === 'INVOICE') return 'FACTURA';
    if (value === 'PaidQuick invoice') return 'Factura de PaidQuick';
    const minimal = /^Invoice (.+)$/.exec(value);
    return minimal ? `Factura ${minimal[1]}` : value;
  }
  if (value === 'ESTIMATE') return 'COTIZACIÓN';
  if (value === 'PaidQuick estimate') return 'Cotización de PaidQuick';
  const estimate = /^Estimate (.+)$/i.exec(value);
  return estimate ? `Cotización ${estimate[1]}` : value;
}

function spanishSubtitle(
  value: string | undefined,
  kind: CustomerDocumentKind,
): string | undefined {
  if (!value) return value;
  if (kind === 'invoice') {
    const prepared = /^Invoice (.+) \| Prepared for (.+)$/.exec(value);
    if (prepared) return `Factura ${prepared[1]} | Preparada para ${prepared[2]}`;
    return value
      .replace(/^Your business(?= \|)/, 'Su negocio')
      .replace(/\| Your client$/, '| su cliente');
  }
  return value
    .replace(/^Your business(?= \|)/, 'Su negocio')
    .replace(/\| Your client$/, '| su cliente');
}

function spanishFooter(value: string | undefined, kind: CustomerDocumentKind): string | undefined {
  if (!value) return value;
  // Free invoices end with the fixed PaidQuick attribution; translate the text before it.
  const attributed =
    /^(.+?)\s+(Made with PaidQuick(?: · paidquickapp\.com(?:\/r\/[a-z0-9]+)?)?)$/.exec(value);
  if (attributed?.[1] && attributed[2]) {
    return `${spanishFooter(attributed[1], kind)} ${attributed[2]}`;
  }
  if (value === 'No account required.') return 'No se requiere una cuenta.';
  if (value === 'Thank you for your business.') return 'Gracias por su preferencia.';
  if (value === 'Thank you for your business. Payment is due by the date shown above.') {
    return 'Gracias por su preferencia. El pago vence en la fecha indicada arriba.';
  }
  if (value === 'Sent with PaidQuick') return 'Enviado con PaidQuick';
  if (value === 'Generated with PaidQuick.') return 'Generado con PaidQuick.';
  if (
    kind === 'estimate' &&
    value === 'Thank you for considering this estimate. Prepared with PaidQuick.'
  ) {
    return 'Gracias por considerar esta cotización. Preparada con PaidQuick.';
  }
  const minimal = /^Thank you for working with (.+)\.$/.exec(value);
  return minimal ? `Gracias por trabajar con ${minimal[1]}.` : value;
}

function spanishNoteLine(value: string): string {
  const exact: Record<string, string> = {
    'Payment options:': 'Opciones de pago:',
    'Payment destination:': 'Destino de pago:',
    'Thank you for your business.': 'Gracias por su preferencia.',
    'Thank you for considering this estimate. Prepared with PaidQuick.':
      'Gracias por considerar esta cotización. Preparada con PaidQuick.',
    'This saved Stripe Payment Link opens unchanged; its configured items and amount are controlled by the freelancer.':
      'Este enlace de pago de Stripe se abre sin cambios; la persona que presta el servicio controla los artículos y el monto configurados.',
    'PayPal.Me requests the outstanding USD amount, using the current payment target. The invoice number is not included in the provider URL.':
      'PayPal.Me solicita el saldo pendiente en USD con el destino de pago actual. La URL del proveedor no incluye el número de factura.',
    'PayPal.Me opens the saved destination unchanged for this invoice currency. PaidQuick does not add amount or invoice-number parameters.':
      'PayPal.Me abre el destino guardado sin cambios para la moneda de esta factura. PaidQuick no agrega parámetros de monto ni número de factura.',
    'Venmo opens the saved destination unchanged; PaidQuick does not invent amount or invoice-number parameters.':
      'Venmo abre el destino guardado sin cambios; PaidQuick no agrega parámetros de monto ni número de factura.',
    'Opens Cash App with the invoice amount filled in.':
      'Abre Cash App con el monto de la factura completado.',
    'This saved Square Payment Link opens unchanged; PaidQuick does not rewrite its amount or invoice details.':
      'Este enlace de pago de Square se abre sin cambios; PaidQuick no modifica su monto ni los datos de la factura.',
    'Follow the freelancer’s Zelle instructions. No provider URL prefill is available.':
      'Sigue las instrucciones de Zelle de quien presta el servicio. No hay una URL del proveedor que se pueda completar automáticamente.',
    'Follow the freelancer’s bank-transfer instructions. No provider URL prefill is available.':
      'Sigue las instrucciones de transferencia bancaria de quien presta el servicio. No hay una URL del proveedor que se pueda completar automáticamente.',
    'Follow the freelancer’s check instructions. No provider URL prefill is available.':
      'Sigue las instrucciones para pagar con cheque de quien presta el servicio. No hay una URL del proveedor que se pueda completar automáticamente.',
  };
  if (exact[value]) return exact[value];
  if (value.startsWith('Subtotal: ')) return value;
  if (value.startsWith('Discount: ')) return value.replace(/^Discount:/, 'Descuento:');
  if (value.startsWith('Taxable subtotal: ')) {
    return value.replace(/^Taxable subtotal:/, 'Subtotal sujeto a impuestos:');
  }
  if (value.startsWith('Tax: ')) return value.replace(/^Tax:/, 'Impuesto:');
  if (value.startsWith('Payment method: '))
    return value.replace(/^Payment method:/, 'Método de pago:');
  if (value.startsWith('Send payment directly to: ')) {
    return value.replace(/^Send payment directly to:/, 'Envía el pago directamente a:');
  }
  // Payment option lines such as "Check: payable to Rivera Painting" or "Bank transfer: ...".
  const methodLine = /^(Check|Bank transfer|Stripe Payment Link|Square Payment Link): (.*)$/.exec(
    value,
  );
  if (methodLine?.[1])
    return `${localizedPaymentMethodLabel(methodLine[1], 'es')}: ${methodLine[2] ?? ''}`;
  const invoiceReference = /^Include invoice (.+) in the payment note\.$/.exec(value);
  if (invoiceReference) return `Incluye la factura ${invoiceReference[1]} en la nota del pago.`;
  return value;
}

function spanishMetaLabel(value: string, kind: CustomerDocumentKind): string {
  const labels: Record<string, string> = {
    'Invoice number': 'Número de factura',
    'Estimate number': 'Número de cotización',
    'Estimate reference': 'Referencia de cotización',
    'Issue date': 'Fecha de emisión',
    'Paid date': 'Fecha de pago',
    'Due date': 'Fecha de vencimiento',
    Due: 'Fecha de vencimiento',
    'Payment terms': 'Condiciones de pago',
    'Payment method': 'Método de pago',
    'Bill to': 'Facturar a',
    From: 'De',
  };
  const translated = labels[value];
  if (translated) return translated;
  return kind === 'estimate' ? value.replace(/^Invoice /, 'Cotización ') : value;
}

function spanishMetaValue(label: string, value: string): string {
  if (label === 'Payment terms') return spanishPaymentTerms(value);
  if (label === 'Issue date' || label === 'Due date' || label === 'Due' || label === 'Paid date') {
    return formatCustomerDocumentDate(value, 'es');
  }
  if (value === 'Not set') return 'No indicada';
  if (value === 'Draft') return 'Borrador';
  if (value === 'Client details to be added') return 'Se agregarán los datos del cliente';
  if (value === 'Business details to be added') return 'Se agregarán los datos del negocio';
  return value;
}

/** Localizes only known system copy; customer descriptions and payment destinations remain intact. */
export function localizeDocumentSpec(
  document: DocumentSpec,
  language: DocumentLanguage,
  kind: CustomerDocumentKind,
): DocumentSpec {
  if (language === 'en') return document;
  const layout = readInvoiceLayout(document);
  const localizedNotes = document.notes?.split('\n').map(spanishNoteLine).join('\n');
  return {
    ...document,
    title: spanishTitle(document.title, kind),
    ...(document.subtitle ? { subtitle: spanishSubtitle(document.subtitle, kind) } : {}),
    ...(document.meta
      ? {
          meta: document.meta.map((row) => ({
            label: spanishMetaLabel(row.label, kind),
            value: spanishMetaValue(row.label, row.value),
          })),
        }
      : {}),
    ...(document.lineItems
      ? {
          lineItems: document.lineItems.map((item) =>
            item.description === 'Discount' && item.unitAmountCents < 0
              ? { ...item, description: 'Descuento' }
              : item.description === 'Line item'
                ? { ...item, description: 'Artículo' }
                : item,
          ),
        }
      : {}),
    ...(localizedNotes ? { notes: localizedNotes } : {}),
    footer: [spanishFooter(document.footer, kind), 'PaidQuick no procesa ni retiene pagos.']
      .filter((value): value is string => Boolean(value))
      .join(' '),
    // The designed templates translate their own labels, dates and terms at render time.
    ...(layout
      ? {
          layout: {
            ...layout,
            language,
            // Placeholder description for an empty line (customer text is left as written).
            lineItems: layout.lineItems.map((item) =>
              item.description === 'Line item' ? { ...item, description: 'Artículo' } : item,
            ),
          },
        }
      : {}),
  };
}

export function localizedPaymentMethodLabel(label: string, language: DocumentLanguage): string {
  if (language === 'en') return label;
  const labels: Record<string, string> = {
    'Stripe Payment Link': 'Enlace de pago de Stripe',
    'Square Payment Link': 'Enlace de pago de Square',
    'Bank transfer': 'Transferencia bancaria',
    Check: 'Cheque',
  };
  return labels[label] ?? label;
}

export function localizedInvoicePaymentTerms(value: string, language: DocumentLanguage): string {
  return language === 'es' ? spanishPaymentTerms(value) : value;
}

export function localizedPaymentInstructionText(value: string, language: DocumentLanguage): string {
  return language === 'es' ? spanishNoteLine(value) : value;
}
