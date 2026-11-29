// @polsia:user-owned — public PaidQuick editorial article.
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArticleStructuredData, JsonLd } from '@/components/custom/seo/structured-data';
import { seoMetadata } from '@/lib/seo';

const articleTitle = 'How to Create an Invoice for a Service Job (Free Template + Example)';
const articleDescription =
  'How to create an invoice for a service job, step by step: what to include, a worked $680 handyman example, how to show a deposit, and a free invoice maker with no signup.';

const linkClass =
  'font-semibold text-primary underline decoration-primary/30 underline-offset-4 transition-colors hover:text-primary/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2';

const exampleLines = [
  {
    description: 'Labor: remove old vanity, install new vanity and faucet, reconnect and test',
    quantity: '1',
    rate: '$380.00',
    amount: '$380.00',
  },
  {
    description: 'Materials: 36" vanity with top, faucet, supply lines, drain parts',
    quantity: '1',
    rate: '$300.00',
    amount: '$300.00',
  },
];

const tradeTemplates = [
  { label: 'Lawn care', href: '/invoice-template/lawn-care' },
  { label: 'Landscaping', href: '/invoice-template/landscaping' },
  { label: 'House cleaning', href: '/invoice-template/cleaning' },
  { label: 'Handyman', href: '/invoice-template/handyman' },
  { label: 'Painting', href: '/invoice-template/painting' },
  { label: 'General contractor', href: '/invoice-template/general-contractor' },
  { label: 'Pressure washing', href: '/invoice-template/pressure-washing' },
  { label: 'Electrician', href: '/invoice-template/electrician' },
  { label: 'Pest control', href: '/invoice-template/pest-control' },
];

const faq = [
  {
    question: 'What is the easiest way to create an invoice?',
    answer:
      'Use a free invoice maker: type your business and client details, add one line per service or material with a quantity and price, set the due date and how to pay you, and download the PDF. PaidQuick does this in the browser with no signup.',
  },
  {
    question: 'Should labor and materials be on separate lines?',
    answer:
      'Yes, when both are part of the job. Separate lines show the client what they paid for and make questions about the total easier to answer.',
  },
  {
    question: 'How do I invoice when the client already paid a deposit?',
    answer:
      'Show the full job price, the deposit received with its date, and the balance due. On the free PaidQuick invoice, put that math in the payment notes and bill the line at the balance; with PaidQuick Pro you can record the deposit and the balance updates for you.',
  },
  {
    question: 'When should I send the invoice?',
    answer:
      'As soon as the job is done, while the work is fresh for the client. For long jobs, agree on deposit and progress payments before you start and invoice each one when it is due.',
  },
];
const articlePath = '/blog/how-to-create-an-invoice';

export const metadata: Metadata = seoMetadata({
  title: articleTitle,
  description: articleDescription,
  path: articlePath,
  type: 'article',
});

const contents = [
  { label: 'What an invoice does', id: 'what-an-invoice-does' },
  { label: 'What to include', id: 'what-to-include' },
  { label: 'How to create an invoice', id: 'how-to-create' },
  { label: 'Worked example: a $680 job', id: 'worked-example' },
  { label: 'Templates by trade', id: 'templates-by-trade' },
  { label: 'Review and send it', id: 'review-and-send' },
  { label: 'Follow up on payment', id: 'follow-up' },
  { label: 'Common invoice mistakes', id: 'common-mistakes' },
  { label: 'FAQ', id: 'faq' },
];

export default function InvoiceGuidePage() {
  return (
    <main className="blog-page bg-background text-foreground">
      <ArticleStructuredData
        headline={articleTitle}
        description={articleDescription}
        path={articlePath}
      />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: faq.map((item) => ({
            '@type': 'Question',
            name: item.question,
            acceptedAnswer: { '@type': 'Answer', text: item.answer },
          })),
        }}
      />
      <article className="mx-auto max-w-4xl px-5 py-16 sm:px-8 sm:py-24">
        <header className="mx-auto max-w-3xl border-b border-border pb-12 text-center sm:pb-16">
          <p className="mb-5 text-xs font-bold uppercase tracking-[0.2em] text-primary">
            PaidQuick invoice guide
          </p>
          <h1 className="font-display text-4xl leading-[1.05] tracking-tight sm:text-6xl">
            {articleTitle}
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-muted-foreground sm:text-xl">
            For plumbers, cleaners, handymen, painters, lawn care and other service businesses: what
            to put on the invoice, a worked example, and a free invoice maker. No signup needed.
          </p>
          <Link
            href="/invoice"
            className="mt-8 inline-flex rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            Create your free invoice
          </Link>
        </header>

        <div className="mx-auto mt-12 max-w-3xl">
          <p className="text-lg leading-8 sm:text-xl sm:leading-9">
            <strong>Short answer:</strong> to create an invoice for a service job, list your
            business and the client, give it an invoice number and a due date, put each service and
            material on its own line with a quantity and price, show the total and any deposit
            already paid, and say how the client can pay you. Then send it as a PDF the day the job
            is done.
          </p>

          <nav
            aria-label="In this article"
            className="my-12 rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8"
          >
            <h2 className="font-display text-2xl tracking-tight">In this article</h2>
            <ol className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
              {contents.map((item) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    className="font-semibold text-primary underline decoration-primary/30 underline-offset-4 transition-colors hover:text-primary/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <div className="space-y-12 text-base leading-8 sm:text-lg sm:leading-9">
            <section aria-labelledby="what-an-invoice-does">
              <h2
                id="what-an-invoice-does"
                className="font-display text-3xl leading-tight tracking-tight sm:text-4xl"
              >
                What an invoice does
              </h2>
              <p className="mt-5">
                An invoice connects a completed piece of work with a specific payment request. It
                tells your client who provided the work, what was delivered, how the amount was
                calculated, and when payment is expected. That clarity helps both sides keep the
                same record of the project.
              </p>
              <p className="mt-5">
                For a freelancer or small service provider, an invoice does not need to be
                complicated. It needs to be complete, consistent, and specific enough that a client
                can review it without guessing.
              </p>
            </section>

            <section aria-labelledby="what-to-include">
              <h2
                id="what-to-include"
                className="font-display text-3xl leading-tight tracking-tight sm:text-4xl"
              >
                What to include on an invoice
              </h2>
              <p className="mt-5">
                Before you write the invoice, gather the details below. The exact tax and payment
                information you need can depend on your situation, so include what applies to your
                work and client.
              </p>
              <ul className="mt-6 space-y-4 rounded-3xl bg-secondary/60 p-6 sm:p-8">
                <li>
                  <strong>Seller details:</strong> your name or business name and a way for the
                  client to contact you.
                </li>
                <li>
                  <strong>Client details:</strong> the client’s name or business name and contact
                  details.
                </li>
                <li>
                  <strong>Invoice number:</strong> a unique identifier you can use when discussing
                  this invoice.
                </li>
                <li>
                  <strong>Issue and due dates:</strong> when the invoice was created and when you
                  expect payment.
                </li>
                <li>
                  <strong>Itemized work:</strong> a plain-language description of each service,
                  product, or project milestone.
                </li>
                <li>
                  <strong>Quantity and rate:</strong> the number of units or hours and the price for
                  each.
                </li>
                <li>
                  <strong>Tax, where applicable:</strong> show any amount you are required to add
                  and label it clearly.
                </li>
                <li>
                  <strong>Total:</strong> the amount due, with the math checked.
                </li>
                <li>
                  <strong>Payment instructions:</strong> how the client should pay and any useful
                  reference to include.
                </li>
              </ul>
            </section>

            <section aria-labelledby="how-to-create">
              <h2
                id="how-to-create"
                className="font-display text-3xl leading-tight tracking-tight sm:text-4xl"
              >
                How to create an invoice
              </h2>
              <ol className="mt-6 space-y-8">
                <li className="flex gap-4">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary font-bold text-primary-foreground">
                    1
                  </span>
                  <div>
                    <h3 className="font-display text-2xl leading-tight">
                      Start with the parties and identifier
                    </h3>
                    <p className="mt-2">
                      Add your seller details, your client’s details, and a unique invoice number.
                      Use the same name and contact information your client will recognize.
                    </p>
                  </div>
                </li>
                <li className="flex gap-4">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary font-bold text-primary-foreground">
                    2
                  </span>
                  <div>
                    <h3 className="font-display text-2xl leading-tight">
                      Describe the work clearly
                    </h3>
                    <p className="mt-2">
                      List each service or item separately. Include the quantity or hours and the
                      rate so the client can see how each line total was reached.
                    </p>
                  </div>
                </li>
                <li className="flex gap-4">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary font-bold text-primary-foreground">
                    3
                  </span>
                  <div>
                    <h3 className="font-display text-2xl leading-tight">
                      Set the dates and payment terms
                    </h3>
                    <p className="mt-2">
                      Show the issue date and a clear due date. If you use a payment term such as
                      “due on receipt” or a set number of days, write it in plain language and make
                      sure it matches the due date.
                    </p>
                  </div>
                </li>
                <li className="flex gap-4">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary font-bold text-primary-foreground">
                    4
                  </span>
                  <div>
                    <h3 className="font-display text-2xl leading-tight">
                      Add the total and payment instructions
                    </h3>
                    <p className="mt-2">
                      Check the subtotal, any applicable tax, and the final total. Tell your client
                      how to pay and what information to include with the payment.
                    </p>
                  </div>
                </li>
              </ol>
            </section>

            <section aria-labelledby="worked-example">
              <h2
                id="worked-example"
                className="font-display text-3xl leading-tight tracking-tight sm:text-4xl"
              >
                Worked example: a $680 handyman job
              </h2>
              <p className="mt-5">
                Example job: a homeowner wants an old bathroom vanity replaced with a new one they
                picked out. The handyman took a $300 deposit for materials before the job. Labor and
                materials go on separate lines.
              </p>
              <div className="mt-6 overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
                <ul className="divide-y divide-border text-base leading-7">
                  {exampleLines.map((line) => (
                    <li key={line.description} className="px-5 py-4 sm:px-6">
                      <p className="font-semibold text-card-foreground">{line.description}</p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {line.quantity} × {line.rate} = {line.amount}
                      </p>
                    </li>
                  ))}
                  <li className="flex items-center justify-between px-5 py-4 font-semibold sm:px-6">
                    <span>Job total</span>
                    <span>$680.00</span>
                  </li>
                </ul>
                <p className="border-t border-border bg-secondary/55 px-5 py-4 text-sm leading-6 text-muted-foreground sm:px-6">
                  <span className="font-semibold text-card-foreground">Notes: </span>
                  Job total: $680.00. Deposit received for materials: $300.00. Balance due: $380.00
                  by the due date. Pay by Zelle or Venmo (details below).
                </p>
              </div>
              <ul className="mt-5 list-disc space-y-2 pl-5 text-base leading-7 text-muted-foreground">
                <li>Sample numbers for the format only. Use the scope and price you agreed.</li>
                <li>
                  Free invoice lines cannot be negative, so keep the deposit math in the notes and
                  bill the balance. More on that in{' '}
                  <Link href="/blog/how-to-show-a-deposit-on-an-invoice" className={linkClass}>
                    how to show a deposit on an invoice
                  </Link>
                  .
                </li>
                <li>
                  Want this job prefilled?{' '}
                  <Link href="/invoice-template/handyman" className={linkClass}>
                    Open the handyman invoice template
                  </Link>
                  .
                </li>
              </ul>
            </section>

            <section aria-labelledby="templates-by-trade">
              <h2
                id="templates-by-trade"
                className="font-display text-3xl leading-tight tracking-tight sm:text-4xl"
              >
                Start from a template for your trade
              </h2>
              <p className="mt-5">
                Each template opens the free invoice maker with typical line items for that trade,
                and shows a worked example, deposit tips and an FAQ.
              </p>
              <ul className="mt-6 grid gap-3 sm:grid-cols-3">
                {tradeTemplates.map((template) => (
                  <li key={template.href}>
                    <Link
                      href={template.href}
                      className="block rounded-2xl border border-border bg-card p-4 text-base font-semibold text-card-foreground transition-colors hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    >
                      {template.label} invoice template
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="mt-5 text-base">
                <Link href="/invoice-templates" className={linkClass}>
                  See all invoice templates
                </Link>{' '}
                ·{' '}
                <Link href="/es/plantillas" hrefLang="es" lang="es" className={linkClass}>
                  Plantillas de factura en español
                </Link>
              </p>
            </section>

            <section aria-labelledby="review-and-send">
              <h2
                id="review-and-send"
                className="font-display text-3xl leading-tight tracking-tight sm:text-4xl"
              >
                Review and send your invoice
              </h2>
              <p className="mt-5">
                Before sending, read the invoice as if you were the client. Confirm the names,
                dates, invoice number, line items, rates, tax, and total. Open the PDF if you
                created one and make sure no text is clipped or missing.
              </p>
              <ul className="mt-6 space-y-3">
                <li>□ The client can tell who sent the invoice and what it is for.</li>
                <li>□ Every line item has a useful description and a visible amount.</li>
                <li>□ The calculations, tax, and total agree with one another.</li>
                <li>□ The due date and payment method are easy to find.</li>
              </ul>
              <p className="mt-6">
                PaidQuick&apos;s free invoice maker needs no account or email, and free invoices are
                unlimited with an instant PDF download. When your details are ready,{' '}
                <Link
                  href="/invoice"
                  className="font-semibold text-primary underline decoration-primary/30 underline-offset-4 transition-colors hover:text-primary/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  create your free invoice
                </Link>{' '}
                and download your PDF.
              </p>
            </section>

            <section aria-labelledby="follow-up">
              <h2
                id="follow-up"
                className="font-display text-3xl leading-tight tracking-tight sm:text-4xl"
              >
                Follow up on payment
              </h2>
              <p className="mt-5">
                Keep a note of when you sent the invoice and check the due date you listed. If the
                date passes without payment, send a short, professional reminder that includes the
                invoice number, amount, original due date, and a copy or link to the invoice. You
                can copy a ready message from{' '}
                <Link href="/blog/how-to-write-a-payment-reminder-message" className={linkClass}>
                  our free payment reminder messages
                </Link>
                .
              </p>
              <p className="mt-5">
                Keep the tone factual and give the client a simple way to confirm the status. For
                future work, agree on the payment timing before you begin and use the same terms on
                the invoice so there is less room for confusion.
              </p>
            </section>

            <section aria-labelledby="common-mistakes">
              <h2
                id="common-mistakes"
                className="font-display text-3xl leading-tight tracking-tight sm:text-4xl"
              >
                Common invoice mistakes to avoid
              </h2>
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <article className="rounded-2xl border border-border bg-card p-5 shadow-sm">
                  <h3 className="font-display text-xl">Missing identifiers</h3>
                  <p className="mt-2 text-base leading-7">
                    Without an invoice number or clear names, it is harder to find the right record
                    later.
                  </p>
                </article>
                <article className="rounded-2xl border border-border bg-card p-5 shadow-sm">
                  <h3 className="font-display text-xl">Vague line items</h3>
                  <p className="mt-2 text-base leading-7">
                    “Services” alone does not explain what was delivered. Name the work and show the
                    quantity and rate.
                  </p>
                </article>
                <article className="rounded-2xl border border-border bg-card p-5 shadow-sm">
                  <h3 className="font-display text-xl">Inconsistent totals</h3>
                  <p className="mt-2 text-base leading-7">
                    Recheck each line, subtotal, tax amount, and final total before you send the
                    PDF.
                  </p>
                </article>
                <article className="rounded-2xl border border-border bg-card p-5 shadow-sm">
                  <h3 className="font-display text-xl">Unclear due dates</h3>
                  <p className="mt-2 text-base leading-7">
                    A payment term without a date can leave both sides guessing. Show one clear due
                    date.
                  </p>
                </article>
              </div>
            </section>
          </div>

          <section aria-labelledby="faq" className="mt-12">
            <h2 id="faq" className="font-display text-3xl leading-tight tracking-tight sm:text-4xl">
              Invoice FAQ
            </h2>
            <div className="mt-6 divide-y divide-border rounded-3xl border border-border bg-card px-6 shadow-sm sm:px-8">
              {faq.map((item) => (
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

          <footer className="mt-16 rounded-3xl bg-primary p-8 text-primary-foreground sm:mt-20 sm:p-12">
            <h2 className="font-display text-3xl leading-tight tracking-tight sm:text-4xl">
              Ready to make the next invoice?
            </h2>
            <p className="mt-4 max-w-2xl text-base leading-7 text-primary-foreground/85 sm:text-lg">
              Make unlimited free invoices without an account and download the PDF instantly. No
              signup needed.
            </p>
            <Link
              href="/invoice"
              className="mt-7 inline-flex rounded-full bg-background px-6 py-3 font-semibold text-foreground transition-colors hover:bg-background/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-primary"
            >
              Create your free invoice
            </Link>
          </footer>
        </div>
      </article>
    </main>
  );
}
