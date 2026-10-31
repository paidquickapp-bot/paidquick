// @polsia:user-owned — transactional email content for guest invoice delivery.
import { canonicalUrl } from '@/lib/business/canonical-url';
import { getPublicProPricingSummary } from '@/lib/business/pro';
import type { DocumentLanguage } from '@/lib/contracts/document-language';
import { type EmailContent, renderEmail } from '@/lib/email/templates';

function formatCents(cents: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);
}

export function guestInvoiceConfirmationEmail(
  confirmationUrl: string,
  language: DocumentLanguage = 'en',
): EmailContent {
  if (language === 'es') {
    const { html, text } = renderEmail({
      heading: 'Confirma tu correo para recibir el PDF de tu factura',
      body: [
        'Toca el botón de abajo para confirmar este correo y recibir el PDF de tu factura.',
        'Este enlace de confirmación vence en 24 horas y solo se puede usar una vez. Si vence, usa el botón de recuperación en la página de confirmación para recibir un enlace nuevo.',
      ],
      cta: { label: 'Confirmar correo y enviar PDF', url: confirmationUrl },
      footer:
        'Pediste un PDF desde la herramienta de facturas de PaidQuick. Si no fuiste tú, puedes ignorar este correo.',
      footerLinks: [{ label: 'PaidQuick', url: canonicalUrl('/es') }],
    });
    return { subject: 'Confirma el PDF de tu factura de PaidQuick', html, text };
  }
  const { html, text } = renderEmail({
    heading: 'Verify your PaidQuick invoice PDF',
    body: [
      'Click the button below to confirm this email address and receive your invoice PDF.',
      'This confirmation link expires in 24 hours and can only be used once. If it expires, use the recovery button on the confirmation page to receive a fresh link.',
    ],
    cta: { label: 'Confirm email and send PDF', url: confirmationUrl },
    footer:
      'You requested a PDF from the PaidQuick invoice generator. If you did not make this request, you can ignore this email.',
    footerLinks: [{ label: 'PaidQuick home', url: canonicalUrl('/') }],
  });
  return { subject: 'Confirm your PaidQuick invoice PDF', html, text };
}

export function guestInvoiceDeliveryEmail(input: {
  fileName: string;
  pdfUrl: string;
  language?: DocumentLanguage;
}): EmailContent {
  if (input.language === 'es') {
    const { html, text } = renderEmail({
      heading: 'El PDF de tu factura está listo',
      body: [
        'Generamos el PDF de tu factura con los datos que escribiste en PaidQuick.',
        'Usa el enlace seguro de abajo para descargarlo. Este enlace está ligado al correo que confirmaste.',
      ],
      cta: { label: `Descargar ${input.fileName}`, url: input.pdfUrl },
      footer:
        'Este PDF se pidió desde la herramienta de facturas de PaidQuick. No se necesitó cuenta ni contraseña.',
      footerLinks: [{ label: 'PaidQuick', url: canonicalUrl('/es') }],
    });
    return { subject: 'El PDF de tu factura de PaidQuick está listo', html, text };
  }
  const { html, text } = renderEmail({
    heading: 'Your PaidQuick invoice PDF is ready',
    body: [
      'Your invoice PDF was generated from the details you entered in PaidQuick.',
      'Use the secure link below to download it. This link is tied to the email address you verified.',
    ],
    cta: { label: `Download ${input.fileName}`, url: input.pdfUrl },
    footer:
      'This PDF was requested from the PaidQuick invoice generator. No account or password was required.',
    footerLinks: [{ label: 'PaidQuick home', url: canonicalUrl('/') }],
  });
  return { subject: 'Your PaidQuick invoice PDF is ready', html, text };
}

export type GuestInvoiceFollowUpStep = 1 | 2 | 3;

export function guestInvoiceFollowUpEmail(input: {
  step: GuestInvoiceFollowUpStep;
  clientName: string;
  invoiceNumber: string;
  amountCents: number;
  dueDate: string;
  unsubscribeUrl: string;
}): EmailContent {
  const invoiceLine = `Your invoice ${input.invoiceNumber} is for ${formatCents(input.amountCents)} and is due ${input.dueDate}.`;
  const content =
    input.step === 1
      ? {
          subject: `Invoice ${input.invoiceNumber} is ready in PaidQuick`,
          heading: 'Your invoice is ready',
          body: [
            `Hi ${input.clientName},`,
            invoiceLine,
            'Keep these details handy as you share the invoice with your client. PaidQuick can help you present the amount and due date clearly without needing an account for this invoice.',
          ],
          cta: { label: 'Create another invoice', url: canonicalUrl('/') },
        }
      : input.step === 2
        ? {
            subject: `Help clients pay invoice ${input.invoiceNumber} faster`,
            heading: 'Make the next payment easier to start',
            body: [
              `Hi ${input.clientName},`,
              invoiceLine,
              'One-tap payment options can help clients get started faster. With PaidQuick Pro, add your own payment destination so a client can tap Pay Now from a hosted invoice. Money goes directly to the freelancer through the provider you choose. PaidQuick never holds or touches it and does not process or verify the payment.',
            ],
            cta: { label: 'See PaidQuick Pro', url: canonicalUrl('/pro') },
          }
        : {
            subject: 'Try PaidQuick Pro: 7 days free, no card needed',
            heading: 'Keep invoices moving with PaidQuick Pro',
            body: [
              `Hi ${input.clientName},`,
              `Your invoice ${input.invoiceNumber} for ${formatCents(input.amountCents)} is a useful starting point for a smoother payment workflow.`,
              `${getPublicProPricingSummary()} Pro adds hosted invoices with your own payment destinations and Pay Now actions, plus tools for sending and tracking invoice work.`,
            ],
            cta: { label: 'Start My 7-Day Free Trial', url: canonicalUrl('/pro') },
          };
  const { html, text } = renderEmail({
    heading: content.heading,
    body: content.body,
    cta: content.cta,
    footer:
      'You opted in to occasional PaidQuick tips and product updates when requesting an invoice PDF.',
    footerLinks: [
      { label: 'Unsubscribe from these emails', url: input.unsubscribeUrl },
      { label: 'PaidQuick home', url: canonicalUrl('/') },
    ],
  });
  return { subject: content.subject, html, text };
}

/** Explicitly labeled product-upgrade communication for the reviewed campaign. */
export function proUpgradeCampaignEmail(input: { unsubscribeUrl: string }): EmailContent {
  const { html, text } = renderEmail({
    heading: 'A PaidQuick Pro upgrade invitation',
    body: [
      'This is a PaidQuick product and upgrade communication for people who asked to hear about PaidQuick updates when requesting an invoice PDF.',
      `PaidQuick Pro adds hosted invoices, your own payment destinations, and Pay Now actions. ${getPublicProPricingSummary()} Pro pauses after 7 days until you choose a plan. PaidQuick never processes or holds payments; clients pay through your own Venmo, Cash App, PayPal, or Zelle account.`,
    ],
    cta: { label: 'See PaidQuick Pro', url: canonicalUrl('/pro') },
    footer:
      'You are receiving this product/upgrade email because you gave affirmative marketing consent in the PaidQuick invoice PDF flow.',
    footerLinks: [
      { label: 'Unsubscribe from product emails', url: input.unsubscribeUrl },
      { label: 'PaidQuick home', url: canonicalUrl('/') },
    ],
  });
  return { subject: 'PaidQuick Pro product update: upgrade your invoice workflow', html, text };
}
