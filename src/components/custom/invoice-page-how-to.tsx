// @polsia:user-owned — "How to make an invoice" steps and FAQ under the free invoice tool.
'use client';

import Link from 'next/link';
import { useUiLanguage } from '@/components/custom/ui-language';
import { INVOICE_PAGE_FAQ_EN } from '@/lib/business/invoice-page-faq';

type HowToCopy = {
  eyebrow: string;
  heading: string;
  intro: string;
  steps: { title: string; body: string }[];
  faqHeading: string;
  faq: { question: string; answer: string }[];
  guideText: string;
  guideLink: string;
  guideHref: string;
  templatesText: string;
  templatesLink: string;
  templatesHref: string;
};

const COPY: Record<'en' | 'es', HowToCopy> = {
  en: {
    eyebrow: 'Step by step',
    heading: 'How to make an invoice in 4 steps',
    intro:
      'You can finish an invoice on your phone in a few minutes. Fill in the form above, then download or share the PDF.',
    steps: [
      {
        title: 'Add your business and your client',
        body: 'Type your business name and phone or email, then the client name and the address where you did the work. If you leave the client name empty, the PDF says “Client”, but adding the name makes the invoice look finished.',
      },
      {
        title: 'List the work, one line per item',
        body: 'Add each service, add-on or material on its own line with a quantity and a price. Picking your trade starts you with sample lines; type your own price on each example, or keep it and the PDF uses the example price as shown.',
      },
      {
        title: 'Set the dates and how to pay you',
        body: 'Check the invoice number, the issue date and the due date. Add the Venmo, Cash App, Zelle or PayPal details you accept so the client knows exactly how to pay.',
      },
      {
        title: 'Download the PDF and send it',
        body: 'Download the PDF, or tap Share PDF to send it by WhatsApp, Messages or email. Keep a copy so you can match the payment when it arrives.',
      },
    ],
    faqHeading: 'Invoice questions',
    faq: INVOICE_PAGE_FAQ_EN,
    guideText: 'Want a full worked example for a service job?',
    guideLink: 'Read how to create an invoice',
    guideHref: '/blog/how-to-create-an-invoice',
    templatesText: 'Or start from your trade:',
    templatesLink: 'invoice templates for lawn care, cleaning, handyman, painting and more',
    templatesHref: '/invoice-templates',
  },
  es: {
    eyebrow: 'Paso a paso',
    heading: 'Cómo hacer una factura en 4 pasos',
    intro:
      'Puedes terminar una factura en tu teléfono en pocos minutos. Llena el formulario de arriba y luego descarga o comparte el PDF.',
    steps: [
      {
        title: 'Pon tu negocio y tu cliente',
        body: 'Escribe el nombre de tu negocio y tu teléfono o correo, y luego el nombre del cliente y la dirección donde hiciste el trabajo. Si dejas el nombre del cliente vacío, el PDF dice “Cliente”, pero con el nombre la factura se ve completa.',
      },
      {
        title: 'Anota el trabajo, una línea por concepto',
        body: 'Pon cada servicio, extra o material en su propia línea con cantidad y precio. Si eliges tu oficio, empiezas con líneas de ejemplo; escribe tu precio en cada ejemplo, o déjalo y el PDF usa el precio de ejemplo tal como se ve.',
      },
      {
        title: 'Revisa las fechas y cómo te pagan',
        body: 'Revisa el número de factura, la fecha de emisión y la fecha de vencimiento. Pon los datos de Venmo, Cash App, Zelle o PayPal que aceptas para que el cliente sepa cómo pagarte.',
      },
      {
        title: 'Descarga el PDF y envíalo',
        body: 'Descarga el PDF o toca Compartir PDF para mandarlo por WhatsApp, Mensajes o correo. Guarda una copia para relacionar el pago cuando llegue.',
      },
    ],
    faqHeading: 'Preguntas sobre facturas',
    faq: [
      {
        question: '¿De verdad es gratis?',
        answer:
          'Sí. Puedes hacer facturas sin límite y descargar cada PDF gratis, sin registrarte y sin cuenta. PaidQuick no cobra comisiones; tu app de pago puede tener las suyas.',
      },
      {
        question: '¿Qué debe llevar una factura?',
        answer:
          'El nombre de tu negocio y tus datos de contacto, el nombre del cliente, un número de factura, la fecha de emisión y la de vencimiento, cada servicio o material en su propia línea con cantidad y precio, el total y cómo puede pagarte el cliente.',
      },
      {
        question: '¿Cómo numero mis facturas?',
        answer:
          'Usa una sola secuencia, como INV-001, INV-002, o con el año, como 2026-001. Nunca repitas un número que ya enviaste y no empieces de nuevo con cada cliente.',
      },
      {
        question: '¿Puedo hacer la factura en español?',
        answer:
          'Sí. Cambia el idioma de la factura a español y cambian las etiquetas (Factura, Total, Fecha de vencimiento). Lo que tú escribes se queda como lo escribiste. Después de cambiar el idioma, puedes tocar "Traducir mis descripciones" (gratis, 3 veces al día) y revisar el resultado antes de descargar.',
      },
      {
        question: '¿Cómo me paga el cliente?',
        answer:
          'Pon tus datos de Venmo, Cash App, Zelle o PayPal en la sección de pago y salen en el PDF. El cliente te paga directamente; PaidQuick nunca procesa ni guarda el dinero. Los botones de pago con un toque y los enlaces de factura son parte de PaidQuick Pro.',
      },
      {
        question: '¿Cómo muestro un depósito que el cliente ya pagó?',
        answer:
          'En la factura gratis, escribe en las notas de pago el total del trabajo, el depósito recibido (con la fecha) y el saldo, y cobra la línea por el saldo. Con PaidQuick Pro puedes registrar el depósito y el saldo se actualiza solo.',
      },
    ],
    guideText: '¿Quieres ver ejemplos por oficio?',
    guideLink: 'Ver las plantillas de factura en español',
    guideHref: '/es/plantillas',
    templatesText: 'Hay plantillas para',
    templatesLink: 'limpieza, jardinería, pintura, handyman y más',
    templatesHref: '/es/plantillas',
  },
};

export function InvoicePageHowTo() {
  const { language } = useUiLanguage();
  const copy = COPY[language === 'es' ? 'es' : 'en'];
  return (
    <section className="mx-auto max-w-5xl px-5 pb-12 sm:px-8" aria-labelledby="invoice-how-to">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">{copy.eyebrow}</p>
      <h2 id="invoice-how-to" className="mt-3 font-display text-2xl tracking-tight sm:text-3xl">
        {copy.heading}
      </h2>
      <p className="mt-3 max-w-2xl leading-7 text-muted-foreground">{copy.intro}</p>
      <ol className="mt-6 grid gap-3 sm:grid-cols-2">
        {copy.steps.map((step, index) => (
          <li key={step.title} className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <p className="text-sm font-semibold text-primary">{index + 1}</p>
            <p className="mt-1 font-semibold text-card-foreground">{step.title}</p>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">{step.body}</p>
          </li>
        ))}
      </ol>
      <p className="mt-5 text-sm leading-6 text-muted-foreground">
        {copy.guideText}{' '}
        <Link
          href={copy.guideHref}
          className="font-semibold text-primary underline-offset-4 hover:underline"
        >
          {copy.guideLink}
        </Link>
        . {copy.templatesText}{' '}
        <Link
          href={copy.templatesHref}
          className="font-semibold text-primary underline-offset-4 hover:underline"
        >
          {copy.templatesLink}
        </Link>
        .
      </p>

      <h2 id="invoice-faq" className="mt-12 font-display text-2xl tracking-tight sm:text-3xl">
        {copy.faqHeading}
      </h2>
      <div className="mt-5 divide-y divide-border rounded-3xl border border-border bg-card px-6 shadow-sm sm:px-8">
        {copy.faq.map((item) => (
          <details key={item.question} className="group py-5">
            <summary className="cursor-pointer list-none pr-8 font-semibold text-card-foreground marker:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4">
              {item.question}
            </summary>
            <p className="mt-3 max-w-3xl text-base leading-7 text-muted-foreground">
              {item.answer}
            </p>
          </details>
        ))}
      </div>
    </section>
  );
}
