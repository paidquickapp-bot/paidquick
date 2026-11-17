// @polsia:user-owned — "<trade> invoice app" landing pages at /for/[trade] and their Spanish
// twins at /es/para/[oficio].
//
// Sample line items are reused from the trade invoice template data
// (invoice-template-pages.ts / spanish-template-pages.ts) so the numbers stay identical across
// the site. Everything else here is written per trade: no statistics, testimonials or
// city-specific claims.
import {
  type InvoiceTemplateSlug,
  invoiceTemplatePages,
} from '@/lib/business/invoice-template-pages';
import {
  type SpanishTradeSlug,
  spanishInvoiceTemplatePages,
} from '@/lib/business/spanish-template-pages';

export type TradeLandingSlug =
  | 'lawn-care'
  | 'pressure-washing'
  | 'cleaning'
  | 'handyman'
  | 'painting'
  | 'landscaping'
  | 'contractors'
  | 'mobile-detailing'
  | 'moving'
  | 'hvac';

export type SpanishTradeLandingSlug =
  | 'cuidado-de-cesped'
  | 'lavado-a-presion'
  | 'limpieza'
  | 'handyman'
  | 'pintura'
  | 'jardineria'
  | 'contratistas'
  | 'detallado-de-autos'
  | 'mudanzas'
  | 'aire-acondicionado';

export type TradeLandingLink = { label: string; href: string };

export type TradeLandingPage = {
  slug: string;
  /** Slug of the same trade in the other language. */
  twinSlug: string;
  /** Short trade name used in links, e.g. "Lawn care". */
  trade: string;
  h1: string;
  metaTitle: string;
  metaDescription: string;
  intro: string[];
  /** Billing situations that are specific to this trade. */
  situations: { title: string; body: string }[];
  lineItems: { label: string; example: string }[];
  lineItemsNote: string;
  /** Trade-specific advice for getting paid by Venmo, Cash App or Zelle. */
  paymentTip: string;
  proIntro: string;
  proFeatures: string[];
  faq: { question: string; answer: string }[];
  /** Matching free invoice template, when one exists. */
  template?: TradeLandingLink;
  /** Other useful reading for this trade. */
  more: TradeLandingLink[];
};

function enLineItems(slug: InvoiceTemplateSlug) {
  return invoiceTemplatePages[slug].lineItems;
}

function esLineItems(slug: SpanishTradeSlug) {
  return spanishInvoiceTemplatePages[slug].lineItems;
}

const EN_SAMPLE_NOTE =
  'Sample entries for formatting only, the same ones used on our invoice template. Prices vary a lot by area, season and job size, so replace them with what you agreed with your client.';

const ES_SAMPLE_NOTE =
  'Son ejemplos solo para mostrar el formato, los mismos de nuestra plantilla de factura. Los precios cambian mucho según la zona, la temporada y el tamaño del trabajo; pon lo que acordaste con tu cliente.';

export const tradeLandingPages: Record<TradeLandingSlug, TradeLandingPage> = {
  'lawn-care': {
    slug: 'lawn-care',
    twinSlug: 'cuidado-de-cesped',
    trade: 'Lawn care',
    h1: 'Free Lawn Care Invoice App',
    metaTitle: 'Free Lawn Care Invoice App: Bill Every Yard From Your Phone | PaidQuick',
    metaDescription:
      'Make lawn care invoices on your phone for free. List mowing, edging and extras, add your Venmo, Cash App or Zelle, and download the PDF. No signup.',
    intro: [
      'Lawn care billing is mostly small amounts, repeated often. You might mow twelve yards on a Tuesday, and every one of those customers needs to know what they owe and how to pay you, without you sitting down at a laptop that night.',
      'PaidQuick lets you make a lawn care invoice from your phone between stops: the property, the visits, any add-ons, and your Venmo, Cash App, PayPal or Zelle details printed right on the PDF. It is free, it has no invoice limit, and you do not need an account to use it.',
    ],
    situations: [
      {
        title: 'Weekly or biweekly routes',
        body: 'Decide whether you bill per visit or once a month. Monthly invoices are fewer messages, but list the visit dates so the customer can match them to the days you showed up.',
      },
      {
        title: 'Rain days and skipped cuts',
        body: 'If a visit was skipped or moved, say so in the notes. A customer who sees four dates when they remember three is the start of a slow payment.',
      },
      {
        title: 'Add-ons the customer asked for',
        body: 'Shrub trimming, leaf cleanup, mulch or haul-away belong on their own lines. "Mowing + extras" invites questions; "Shrub trimming, front beds" does not.',
      },
    ],
    lineItems: enLineItems('lawn-care'),
    lineItemsNote: EN_SAMPLE_NOTE,
    paymentTip:
      'Many lawn customers pay right after they see the yard. Send the invoice the same day, while the fresh cut is the reminder, and put your exact Venmo or Cash App handle on it so nobody has to text you to ask.',
    proIntro:
      'If you run a route, Pro takes the repetitive part off your plate. Set a monthly invoice to go out on its own, and let PaidQuick send the polite reminder when one is late.',
    proFeatures: [
      'Recurring invoices for weekly or monthly customers',
      'Automatic payment reminders, so you are not the one chasing',
      'An online invoice link with tap-to-pay buttons for your payment apps',
      'Payment tracking so you can see who on the route still owes',
    ],
    faq: [
      {
        question: 'Should I bill lawn customers per cut or per month?',
        answer:
          'Either works. Per-cut invoices are simple for one-time or on-call customers. Monthly invoices suit regular routes; list each visit date on the invoice so the total is easy to check.',
      },
      {
        question: 'Can I put my Cash App or Venmo on a lawn care invoice?',
        answer:
          'Yes. In the free invoice tool you can add your Venmo, Cash App, PayPal or Zelle details and they print on the PDF. PaidQuick does not take a cut; the payment app may have its own fees.',
      },
      {
        question: 'Do I need to sign up to make a lawn care invoice?',
        answer:
          'No. Open the free invoice tool, fill it in and download the PDF. An account is only needed if you want Pro features like recurring invoices or reminders.',
      },
      {
        question: 'How do I handle a customer who skips a week?',
        answer:
          'Only bill the visits you actually did, and add a short note such as "No service 6/14 per your request." It keeps the record clear if the customer asks later.',
      },
    ],
    template: { label: 'Lawn care invoice template', href: '/invoice-template/lawn-care' },
    more: [
      { label: 'Lawn care estimate template', href: '/estimate-template/lawn-care' },
      {
        label: 'How much to charge for lawn mowing',
        href: '/blog/how-much-to-charge-for-lawn-mowing',
      },
    ],
  },
  'pressure-washing': {
    slug: 'pressure-washing',
    twinSlug: 'lavado-a-presion',
    trade: 'Pressure washing',
    h1: 'Free Pressure Washing Invoice App',
    metaTitle: 'Free Pressure Washing Invoice App: Invoice on Site | PaidQuick',
    metaDescription:
      'Invoice pressure washing jobs from the driveway. List each surface, add your Venmo, Cash App or Zelle, and send a free PDF before you pack up. No signup.',
    intro: [
      'Pressure washing jobs are usually one visit, and the homeowner is often standing right there when you finish. That is the best moment to get paid, and the worst moment to be fumbling for a way to write up the bill.',
      'With PaidQuick you can make the invoice on your phone before the hoses are rolled up: driveway, walkway, siding and any treatment on separate lines, your payment app details at the bottom, and a PDF you can text or email on the spot. The invoice tool is free and needs no signup.',
    ],
    situations: [
      {
        title: 'Several surfaces, one visit',
        body: 'Give each surface its own line. If the customer adds the back patio after seeing the driveway, it shows up as a separate approved item instead of a surprise in the total.',
      },
      {
        title: 'Square footage or flat rate',
        body: 'If you priced by the square foot, put the size in the description. If you charge a minimum, say so. The customer can see how you got to the number.',
      },
      {
        title: 'Property managers and commercial work',
        body: 'Add the site address and any work-order or PO number they gave you. Those clients often pay on terms, so put a real due date on the invoice.',
      },
    ],
    lineItems: enLineItems('pressure-washing'),
    lineItemsNote: EN_SAMPLE_NOTE,
    paymentTip:
      'Ask how they want to pay when you quote the job, not after. If it is Zelle, confirm the email or phone number on your invoice is the one your bank account uses, then let them pay while you are still on site and check your app before you leave.',
    proIntro:
      'Bigger jobs like full-house washes or roof soft-washing are where Pro helps: send an estimate, collect a deposit before you show up, and turn it into an invoice when the job is done.',
    proFeatures: [
      'Estimates the customer can approve, with an optional deposit',
      'Tap-to-pay buttons on an online invoice link the customer opens on their phone',
      'Card payments through your own Stripe account',
      'Automatic reminders for property managers who pay later',
    ],
    faq: [
      {
        question: 'Can I invoice a pressure washing job on site?',
        answer:
          'Yes. The free invoice tool works in your phone browser. Fill in the surfaces and amounts, download the PDF and text or email it to the customer before you leave.',
      },
      {
        question: 'Should I list each surface separately?',
        answer:
          'It helps. Separate lines for the driveway, walkway, siding or deck make the total easy to check and make add-ons obvious.',
      },
      {
        question: 'How do I get a deposit for a big wash job?',
        answer:
          'With Pro you can send an estimate that asks for a deposit before the job, and the confirmed deposit carries over to the final invoice. On the free plan, send a separate deposit invoice; on the final invoice, write the job total, the deposit received and the balance due in the payment notes (free line items cannot be negative).',
      },
    ],
    template: {
      label: 'Pressure washing invoice template',
      href: '/invoice-template/pressure-washing',
    },
    more: [
      {
        label: 'Pressure washing estimate template',
        href: '/estimate-template/pressure-washing',
      },
      {
        label: 'How to ask for a deposit before you start',
        href: '/blog/how-to-ask-a-client-for-a-deposit',
      },
    ],
  },
  cleaning: {
    slug: 'cleaning',
    twinSlug: 'limpieza',
    trade: 'Cleaning',
    h1: 'Free Cleaning Invoice App',
    metaTitle: 'Free Cleaning Invoice App for House Cleaners | PaidQuick',
    metaDescription:
      'Free invoices for house cleaners and cleaning businesses. Bill regular cleans, deep cleans and add-ons, add Venmo, Cash App or Zelle, and send a PDF. No signup.',
    intro: [
      'Cleaning clients are often regulars: the same house every week or every other week, sometimes with a key under the mat and nobody home. You finish, you lock up, and the invoice has to do the talking for you.',
      'PaidQuick gives house cleaners and small cleaning businesses a free way to send clear invoices from a phone: the address, the date, the type of clean, any extras, and how to pay you by Venmo, Cash App, PayPal or Zelle. No account and no monthly fee for the basic tool.',
    ],
    situations: [
      {
        title: 'Recurring cleans',
        body: 'Say which visits the invoice covers and how often you come. If the client pays per visit, one short invoice per clean is fine; if they pay monthly, list the dates.',
      },
      {
        title: 'Deep cleans and move-outs',
        body: 'These cost more than a regular clean, so describe the scope: which rooms, inside appliances, baseboards. Clients pay faster when they can see what the extra money was for.',
      },
      {
        title: 'Extras and supplies',
        body: 'Inside the oven, inside the fridge, interior windows, laundry. Put each agreed extra on its own line, and list supplies separately only if that is how you priced them.',
      },
    ],
    lineItems: enLineItems('cleaning'),
    lineItemsNote: EN_SAMPLE_NOTE,
    paymentTip:
      'When the client is not home, the invoice is the only thing they see. Send it right after you lock up, with your Zelle or Venmo details printed on it, so paying takes them less than a minute.',
    proIntro:
      'If most of your clients are weekly or biweekly, Pro can send their invoices for you on a schedule and nudge the ones who forget.',
    proFeatures: [
      'Recurring invoices for regular clients',
      'Automatic payment reminders',
      'Tap-to-pay buttons on an online invoice link',
      'A simple list of who has paid and who has not',
    ],
    faq: [
      {
        question: 'What should a house cleaning invoice include?',
        answer:
          'Your name or business name, the client and service address, the date, the type of clean, any extras, the total, the due date and how to pay you.',
      },
      {
        question: 'Can I send cleaning invoices in Spanish?',
        answer:
          'Yes. The free invoice tool can make the invoice in English or Spanish, so you can send each client the version they read best.',
      },
      {
        question: 'Is the cleaning invoice app really free?',
        answer:
          'Yes. Making and downloading invoices is free with no limit and no signup. Pro is optional and adds things like recurring invoices and reminders.',
      },
    ],
    template: { label: 'Cleaning invoice template', href: '/invoice-template/cleaning' },
    more: [
      { label: 'Cleaning estimate template', href: '/estimate-template/cleaning' },
      {
        label: 'Getting paid with Zelle, Venmo or Cash App',
        href: '/blog/get-paid-with-zelle-venmo-cash-app',
      },
    ],
  },
  handyman: {
    slug: 'handyman',
    twinSlug: 'handyman',
    trade: 'Handyman',
    h1: 'Free Handyman Invoice App',
    metaTitle: 'Free Handyman Invoice App: Itemize Every Repair | PaidQuick',
    metaDescription:
      'Make handyman invoices on your phone for free. Put each repair, parts and labor on its own line, add Venmo, Cash App or Zelle, and send a PDF. No signup.',
    intro: [
      'A handyman visit is rarely one thing. You came for a leaky faucet, then tightened two cabinet doors, patched a nail hole and swapped a light switch. If all of that turns into one number on the bill, the customer has to trust you on the math.',
      'PaidQuick makes it easy to put each repair on its own line, separate parts from labor, and finish with your payment details on the PDF. You can do it from your truck before the next job, for free, without creating an account.',
    ],
    situations: [
      {
        title: 'Punch lists',
        body: 'One line per task, with the room or fixture: "Replace bathroom faucet cartridge", "Adjust two kitchen cabinet hinges". It reads like the list the customer gave you.',
      },
      {
        title: 'Parts you bought',
        body: 'List parts or materials on their own line. If you picked them up on the way, keep the receipt; the customer may ask, and it backs up the number.',
      },
      {
        title: 'Extra work added on the spot',
        body: 'If the customer asks for something new mid-visit, mark it as an approved extra in the description. Hourly or flat, write down which one you used.',
      },
    ],
    lineItems: enLineItems('handyman'),
    lineItemsNote:
      'Illustrative example ranges from our handyman template, not quotes. Your labor rate, the job and local requirements decide the real price.',
    paymentTip:
      'For small repair visits, ask to be paid before you leave. Show the customer the invoice on your phone, let them pay by Zelle or Cash App, and wait until the payment shows in your own app, not just on their screen.',
    proIntro:
      'For bigger jobs with materials up front, like a bathroom refresh or a fence repair, Pro lets you send an estimate with a deposit so you are not paying for parts out of pocket.',
    proFeatures: [
      'Estimates with deposits for larger repairs',
      'Card payments through your own Stripe account for customers without payment apps',
      'An online invoice link with tap-to-pay buttons',
      'Automatic reminders and payment tracking',
    ],
    faq: [
      {
        question: 'Should a handyman charge hourly or by the job?',
        answer:
          'Both are common. Whichever you use, say it on the invoice: "2 hours at your hourly rate" or "Flat rate: replace faucet". Mixing them without saying so is what confuses customers.',
      },
      {
        question: 'How do I list materials on a handyman invoice?',
        answer:
          'Put parts and materials on their own line with a short description, separate from labor. Keep your receipts in case the customer asks.',
      },
      {
        question: 'Can customers pay me with a card?',
        answer:
          'On the free plan, the invoice shows your Venmo, Cash App, PayPal or Zelle details. With Pro you can connect your own Stripe account so customers can pay by card from the invoice link.',
      },
    ],
    template: { label: 'Handyman invoice template', href: '/invoice-template/handyman' },
    more: [
      {
        label: 'How to ask for a deposit before you start',
        href: '/blog/how-to-ask-a-client-for-a-deposit',
      },
      { label: 'Contractor invoice essentials', href: '/blog/contractor-invoice-essentials' },
    ],
  },
  painting: {
    slug: 'painting',
    twinSlug: 'pintura',
    trade: 'Painting',
    h1: 'Free Painting Invoice App',
    metaTitle: 'Free Painting Invoice App for Painters | PaidQuick',
    metaDescription:
      'Free invoices for painters. Bill deposits, progress and final balances by room or phase, add Venmo, Cash App or Zelle, and send a PDF. No signup.',
    intro: [
      'Painting jobs usually take days, cost more than most home services, and need paint bought before the first coat goes on. That is why painters so often bill in stages: a deposit, maybe a progress payment, and the final balance.',
      'PaidQuick helps you keep each of those invoices clear. Label it as a deposit, progress or final invoice, break the work down by room or wall, list materials separately, and print your payment details on the PDF. The invoice tool is free with no signup.',
    ],
    situations: [
      {
        title: 'Deposit, progress, final',
        body: 'Put the stage in the invoice title or first line, for example "Final balance: interior repaint". On the final invoice, show the job total, the deposit already paid and the balance due, so the remaining amount is obvious.',
      },
      {
        title: 'Room by room',
        body: 'One line per room, elevation or phase is easier to check than a single "interior painting" line, especially if the customer walks through with the invoice in hand.',
      },
      {
        title: 'Prep and change orders',
        body: 'Patching, sanding and priming are real work; list them so they do not look like padding. If the customer added a room or changed a color mid-job, reference that change.',
      },
    ],
    lineItems: enLineItems('painting'),
    lineItemsNote: EN_SAMPLE_NOTE,
    paymentTip:
      'For a deposit, send the invoice when the customer approves the quote and wait for the payment to land before buying paint. For the final balance, walk the job with them first, then send the invoice while you are both happy with the result.',
    proIntro:
      'Pro is built for the way painting jobs are paid: send an estimate with a deposit, get approval, and turn the estimate into the final invoice without retyping it.',
    proFeatures: [
      'Estimates with a deposit request',
      'Turn an approved estimate into an invoice',
      'Card payments through your own Stripe account for larger balances',
      'Payment tracking across deposit and final invoices',
    ],
    faq: [
      {
        question: 'How much deposit should a painter ask for?',
        answer:
          'There is no single rule; it depends on the job, the cost of materials and any rules where you work. Whatever you choose, put it in writing before the job and show it as already paid on the final invoice.',
      },
      {
        question: 'Should paint be on its own line?',
        answer:
          'Usually yes. Listing paint and supplies separately from labor helps the customer understand the total, especially on larger jobs.',
      },
      {
        question: 'Can I make an invoice for each stage of a painting job?',
        answer:
          'Yes. Make a separate invoice for the deposit, any progress payment and the final balance, and label each one clearly.',
      },
    ],
    template: { label: 'Painting invoice template', href: '/invoice-template/painting' },
    more: [
      { label: 'Painting estimate template', href: '/estimate-template/painting' },
      {
        label: 'How to ask for a deposit before you start',
        href: '/blog/how-to-ask-a-client-for-a-deposit',
      },
    ],
  },
  landscaping: {
    slug: 'landscaping',
    twinSlug: 'jardineria',
    trade: 'Landscaping',
    h1: 'Free Landscaping Invoice App',
    metaTitle: 'Free Landscaping Invoice App: Maintenance and Projects | PaidQuick',
    metaDescription:
      'Free landscaping invoices for maintenance routes and install projects. List plants, mulch and labor, add Venmo, Cash App or Zelle, and send a PDF. No signup.',
    intro: [
      'Landscaping usually means two kinds of billing at once: steady maintenance that repeats every month, and projects like new beds, sod or plantings where you buy a truckload of materials before you get paid.',
      'PaidQuick handles both from your phone. Bill a maintenance month with the visit dates, or bill a project with plants, mulch, soil and labor on separate lines. Your Venmo, Cash App, PayPal or Zelle details print on the PDF. Free, unlimited, no signup.',
    ],
    situations: [
      {
        title: 'Maintenance accounts',
        body: 'Show the billing period and the visits it covers. If the customer approved an extra during the month, add it as its own line rather than bumping the monthly price.',
      },
      {
        title: 'Install projects',
        body: 'List plants by type and quantity, mulch or soil by the yard, and labor separately. A detailed project invoice is easier to approve and harder to dispute.',
      },
      {
        title: 'Materials bought up front',
        body: 'For projects with a big materials bill, ask for a deposit first and show it as already paid on the final invoice.',
      },
    ],
    lineItems: enLineItems('landscaping'),
    lineItemsNote:
      'Illustrative example ranges from our landscaping template, not quotes. Yard size, season, materials and your area all change the real price.',
    paymentTip:
      'For maintenance customers, send the invoice on the same day each month so it becomes routine. For projects, send the final invoice at the walkthrough, and make sure your payment app details are on it so they can pay right there.',
    proIntro:
      'Pro fits landscapers who have both routes and projects: recurring invoices for maintenance, and estimates with deposits for installs.',
    proFeatures: [
      'Recurring invoices for maintenance accounts',
      'Estimates with deposits for planting and install projects',
      'Automatic reminders for late payers',
      'Tap-to-pay buttons on an online invoice link',
    ],
    faq: [
      {
        question: 'How do I invoice landscaping materials?',
        answer:
          'Put each material on its own line with a quantity, such as plants by count or mulch by the cubic yard, and list labor separately.',
      },
      {
        question: 'What is the difference between this and the lawn care page?',
        answer:
          'Lawn care billing is mostly recurring mowing. Landscaping adds install projects with materials, which is where deposits and detailed line items matter most.',
      },
      {
        question: 'Can I use PaidQuick for commercial landscaping clients?',
        answer:
          'Yes. Add the property or site name and any PO number they give you, and set the due date to match the terms you agreed.',
      },
    ],
    template: { label: 'Landscaping invoice template', href: '/invoice-template/landscaping' },
    more: [
      { label: 'Lawn care invoice app', href: '/for/lawn-care' },
      {
        label: 'How to ask for a deposit before you start',
        href: '/blog/how-to-ask-a-client-for-a-deposit',
      },
    ],
  },
  contractors: {
    slug: 'contractors',
    twinSlug: 'contratistas',
    trade: 'Contractors',
    h1: 'Free Invoice App for Contractors',
    metaTitle: 'Free Invoice App for Small Contractors | PaidQuick',
    metaDescription:
      'A free invoice app for small contractors. Separate labor and materials, bill deposits and change orders, add Venmo, Cash App or Zelle, and send a PDF.',
    intro: [
      'Small contractors juggle bigger numbers than most service businesses: materials bought in advance, jobs that run for weeks, and changes the customer asks for halfway through. A vague invoice on a job like that is how payments stall.',
      'PaidQuick gives you a free, phone-friendly way to send invoices that hold up: labor and materials on separate lines, change orders labeled, deposits shown as already paid, and your payment details printed on the PDF. No signup for the free tool.',
    ],
    situations: [
      {
        title: 'Labor and materials',
        body: 'Keep them on separate lines. Customers, and anyone helping you with taxes, can see what was work and what was supplies.',
      },
      {
        title: 'Change orders',
        body: 'When the customer approves extra work, give it its own line that names the change and when it was approved. Do not fold it into the original price.',
      },
      {
        title: 'Deposits and progress billing',
        body: 'Label every invoice as a deposit, progress payment or final balance, and show what has already been paid so the remaining amount is never a surprise.',
      },
    ],
    lineItems: [
      { label: 'Labor: framing and installation', example: '16 hours × your hourly rate' },
      { label: 'Materials (itemized per receipt)', example: '1 allowance × agreed amount' },
      { label: 'Change order #1: added closet shelving', example: '1 item × agreed price' },
      {
        label: 'Final balance after deposit (say the deposit amount in the line)',
        example: '1 item × balance still owed',
      },
    ],
    lineItemsNote:
      'A layout example, not prices. Use the rates and amounts from your own written agreement, and follow any licensing or contract rules that apply where you work.',
    paymentTip:
      'Larger payments by Zelle or a payment app can hit daily or per-payment limits that depend on the customer’s bank or account. Agree up front how a big balance will be paid, and for bigger amounts consider card or bank payment through your own Stripe account.',
    proIntro:
      'Pro is made for jobs that are paid in pieces: estimates the customer approves, a deposit before you start, and a clear record of what has been paid.',
    proFeatures: [
      'Estimates with deposits, approved online by the customer',
      'Card payments through your own Stripe account',
      'Payment tracking across deposits and final invoices',
      'Automatic reminders on overdue balances',
    ],
    faq: [
      {
        question: 'What should a contractor invoice include?',
        answer:
          'Your business and client details, the job address, invoice number and dates, labor and materials on separate lines, any change orders, deposits already paid, the balance due and how to pay.',
      },
      {
        question: 'How do I show a deposit on the final invoice?',
        answer:
          'Show the full job total, the deposit received (date and method) and the balance due. On a free PaidQuick invoice, line items cannot be negative, so write the job total, the deposit received (date and method) and the balance due in the payment notes, and bill the balance. With Pro, record the deposit and the balance updates for you.',
      },
      {
        question: 'Is PaidQuick a full construction accounting system?',
        answer:
          'No. It is a simple invoicing tool for small contractors. If you need job costing, payroll or lien paperwork, use a dedicated system or a professional alongside it.',
      },
    ],
    more: [
      { label: 'Contractor invoice essentials', href: '/blog/contractor-invoice-essentials' },
      { label: 'Estimate templates', href: '/estimate-templates' },
      {
        label: 'How to ask for a deposit before you start',
        href: '/blog/how-to-ask-a-client-for-a-deposit',
      },
    ],
  },
  'mobile-detailing': {
    slug: 'mobile-detailing',
    twinSlug: 'detallado-de-autos',
    trade: 'Mobile detailing',
    h1: 'Free Mobile Detailing Invoice App',
    metaTitle: 'Free Mobile Detailing Invoice App: Bill in the Driveway | PaidQuick',
    metaDescription:
      'Invoice detailing jobs from the driveway. List packages and add-ons, add your Venmo, Cash App or Zelle, and send a free PDF before you drive off. No signup.',
    intro: [
      "Mobile detailing happens in a customer's driveway or office parking lot, and they usually walk out to look at the car the minute you finish. That walk-around is when they are happiest and most ready to pay.",
      'PaidQuick lets you write the invoice on your phone while the last panel dries: the package, each add-on on its own line, the vehicle, and your Venmo, Cash App, PayPal or Zelle details on the PDF. It is free and you do not need an account.',
    ],
    situations: [
      {
        title: 'Packages plus add-ons',
        body: 'Put the package on one line and every extra (pet hair, odor treatment, headlight restoration, engine bay) on its own line. Add-ons hidden inside one total are the first thing a customer questions.',
      },
      {
        title: 'More than one vehicle',
        body: 'Detailing two cars at the same house? List each vehicle with its year, make or color so the customer can see what was done to which car.',
      },
      {
        title: 'Condition surcharges',
        body: 'If a car needed extra time because of heavy dirt, sand or pet hair, say so on the invoice and, ideally, mention it before you start. A surprise fee is how a five-star job turns into a slow payment.',
      },
    ],
    lineItems: enLineItems('mobile-detailing'),
    lineItemsNote: EN_SAMPLE_NOTE,
    paymentTip:
      'Tell the customer how you take payment when they book, then send the invoice during the walk-around. Most people pay by Venmo, Cash App or Zelle on the spot when your exact handle is printed on the invoice in front of them.',
    proIntro:
      'For ceramic coatings and full paint correction, ask for a deposit before you book the day. Pro sends an estimate the customer approves, collects the deposit, and reminds them if the balance is late.',
    proFeatures: [
      'Estimates the customer can approve, with an optional deposit',
      'An online invoice link with tap-to-pay buttons for your payment apps',
      'Automatic payment reminders, so you are not the one chasing',
      'Payment tracking so you can see who still owes',
    ],
    faq: [
      {
        question: 'Can I send a detailing invoice before I leave the customer?',
        answer:
          'Yes. The free invoice tool works in your phone browser. Fill it in, download the PDF and text or email it while you are still there.',
      },
      {
        question: 'Should add-ons be on separate lines?',
        answer:
          'Yes. Separate lines for each add-on make the total easy to check and show the customer exactly what the extra work was.',
      },
      {
        question: 'Do I need to sign up to make a detailing invoice?',
        answer:
          'No. The invoice tool is free with no signup. An account is only needed for Pro features such as deposits and reminders.',
      },
    ],
    template: {
      label: 'Mobile detailing invoice template',
      href: '/invoice-template/mobile-detailing',
    },
    more: [
      {
        label: 'How to ask for a deposit before you start',
        href: '/blog/how-to-ask-a-client-for-a-deposit',
      },
    ],
  },
  moving: {
    slug: 'moving',
    twinSlug: 'mudanzas',
    trade: 'Moving',
    h1: 'Free Moving Invoice App for Small Movers',
    metaTitle: 'Free Moving Invoice App for Small Movers and Haulers | PaidQuick',
    metaDescription:
      'Free invoices for small movers. Bill hours, crew, truck and materials, add Venmo, Cash App or Zelle, and send a PDF when the last box is in. No signup.',
    intro: [
      'Moving jobs are long days that end with a tired customer and a truck that has to be somewhere else. If the invoice is not ready when the last box goes in, payment often waits until next week.',
      'With PaidQuick you can build the invoice on your phone as the job goes: crew hours, truck time, stairs or long carries, boxes and wrap, and your payment app details at the bottom. It is free and needs no signup.',
    ],
    situations: [
      {
        title: 'Hourly jobs',
        body: 'Write the start and finish times and the crew size on the invoice. A customer who can see 3 movers from 8:00 to 1:30 does not need to argue about the total.',
      },
      {
        title: 'Extras that come up on the day',
        body: 'Stairs, a piano, an extra stop or materials used belong on their own lines. Agree on them before you do them, then list them exactly as agreed.',
      },
      {
        title: 'Deposits to hold the date',
        body: 'Booked dates are your inventory. Take a deposit to hold the day and show it as already paid on the final invoice so the balance is clear.',
      },
    ],
    lineItems: enLineItems('moving'),
    lineItemsNote: EN_SAMPLE_NOTE,
    paymentTip:
      'Settle how you get paid when you book, and send the invoice before the truck leaves. Ask the customer to pay while you are still there and check your app before you drive off.',
    proIntro:
      'Pro is built for the deposit part of moving: send an estimate, have the customer approve it and pay a deposit to hold the date, then bill the balance on moving day.',
    proFeatures: [
      'Estimates the customer can approve, with an optional deposit',
      'An online invoice link with tap-to-pay buttons for your payment apps',
      'Automatic payment reminders for balances that are late',
      'Payment tracking so you can see who still owes',
    ],
    faq: [
      {
        question: 'How should I invoice an hourly move?',
        answer:
          'List the crew size, the start and finish times and the hourly rate, then any extras on separate lines. That makes the total easy to check.',
      },
      {
        question: 'Can I take a deposit to hold a moving date?',
        answer:
          'With Pro you can send an estimate that asks for a deposit, and the confirmed deposit carries over to the final invoice. On the free plan, send a separate deposit invoice; on the final invoice, write the job total, the deposit received and the balance due in the payment notes (free line items cannot be negative).',
      },
      {
        question: 'Is PaidQuick a licensing or insurance tool for movers?',
        answer:
          'No. It is a simple invoice tool. Licensing, insurance and valuation rules depend on your state; check them with the right agency.',
      },
    ],
    template: { label: 'Moving invoice template', href: '/invoice-template/moving' },
    more: [
      {
        label: 'How to ask for a deposit before you start',
        href: '/blog/how-to-ask-a-client-for-a-deposit',
      },
    ],
  },
  hvac: {
    slug: 'hvac',
    twinSlug: 'aire-acondicionado',
    trade: 'HVAC',
    h1: 'Free HVAC Invoice App for Small Shops',
    metaTitle: 'Free HVAC Invoice App: Service Calls, Parts and Labor | PaidQuick',
    metaDescription:
      'Free HVAC invoices for service calls and repairs. Separate the trip charge, parts and labor, add Venmo, Cash App or Zelle, and send a PDF. No signup.',
    intro: [
      'An HVAC service call usually has three parts the homeowner wants to understand: what it cost for you to show up, what you replaced, and how long it took. When those are mixed into one number, the questions start.',
      'PaidQuick lets a one-truck HVAC shop write a clear invoice from the job: the service call or diagnostic fee, each part, labor, and your Venmo, Cash App, PayPal or Zelle details on the PDF. It is free and needs no signup.',
    ],
    situations: [
      {
        title: 'Service call and diagnostic fees',
        body: 'Put the trip or diagnostic charge on its own line, and say whether it is credited toward the repair if they go ahead. Customers accept a fee they were told about.',
      },
      {
        title: 'Parts and labor',
        body: 'List each part (capacitor, contactor, refrigerant) separately from labor. It shows the customer what was replaced and helps you later if the same unit fails again.',
      },
      {
        title: 'Maintenance plans and repeat visits',
        body: 'For seasonal tune-ups, note the visit and the system serviced. A clear history makes the next visit an easy yes.',
      },
    ],
    lineItems: enLineItems('hvac'),
    lineItemsNote: EN_SAMPLE_NOTE,
    paymentTip:
      'Homeowners are most ready to pay when the air is blowing cold again. Send the invoice before you leave the driveway, with your payment app details printed on it.',
    proIntro:
      'For replacements and larger repairs, Pro lets you send an estimate the homeowner approves, collect a deposit before you order equipment, and remind them if the balance is late.',
    proFeatures: [
      'Estimates the customer can approve, with an optional deposit',
      'Tap-to-pay buttons on an online invoice link the customer opens on their phone',
      'Card payments through your own Stripe account',
      'Automatic reminders for customers who pay later',
    ],
    faq: [
      {
        question: 'Should the diagnostic fee be on its own line?',
        answer:
          'Yes. A separate line, with a note if it is credited toward the repair, avoids most questions about the total.',
      },
      {
        question: 'Can I collect a deposit before ordering a new unit?',
        answer:
          'With Pro you can send an estimate that asks for a deposit, and the confirmed deposit carries over to the final invoice. On the free plan, send a separate deposit invoice; on the final invoice, write the job total, the deposit received and the balance due in the payment notes (free line items cannot be negative).',
      },
      {
        question: 'Is PaidQuick field-service software?',
        answer:
          'No. It is a simple invoice and estimate tool for small shops. If you need dispatching or inventory, use a field-service system.',
      },
    ],
    template: { label: 'HVAC invoice template', href: '/invoice-template/hvac' },
    more: [
      {
        label: 'How to ask for a deposit before you start',
        href: '/blog/how-to-ask-a-client-for-a-deposit',
      },
    ],
  },
};

export const spanishTradeLandingPages: Record<SpanishTradeLandingSlug, TradeLandingPage> = {
  'cuidado-de-cesped': {
    slug: 'cuidado-de-cesped',
    twinSlug: 'lawn-care',
    trade: 'Cuidado de césped',
    h1: 'App de facturas gratis para cuidado de césped',
    metaTitle: 'App de facturas gratis para cuidado de césped | PaidQuick',
    metaDescription:
      'Haz facturas de corte de césped desde tu celular, gratis. Anota cortes, orillado y extras, agrega tu Venmo, Cash App o Zelle y descarga el PDF. Sin registrarte.',
    intro: [
      'En el corte de césped se cobra poco pero muchas veces. Puedes hacer doce yardas en un día, y cada cliente tiene que saber cuánto debe y cómo pagarte, sin que tú te sientes en la noche a hacer papeles.',
      'Con PaidQuick haces la factura desde el celular entre una casa y otra: la propiedad, las visitas, los extras y tus datos de Venmo, Cash App, PayPal o Zelle impresos en el PDF. Es gratis, sin límite de facturas y sin crear cuenta.',
    ],
    situations: [
      {
        title: 'Rutas semanales o cada dos semanas',
        body: 'Decide si cobras por visita o una vez al mes. Si cobras al mes, anota las fechas de cada visita para que el cliente pueda comprobarlas.',
      },
      {
        title: 'Días de lluvia y cortes que no se hicieron',
        body: 'Si una visita se canceló o se movió, ponlo en las notas. Si el cliente ve cuatro fechas y recuerda tres, el pago se atrasa.',
      },
      {
        title: 'Extras que pidió el cliente',
        body: 'La poda de arbustos, la limpieza de hojas, el mulch o sacar la basura van en su propia línea. "Corte + extras" genera preguntas; "Poda de arbustos del frente" no.',
      },
    ],
    lineItems: esLineItems('cuidado-de-cesped'),
    lineItemsNote: ES_SAMPLE_NOTE,
    paymentTip:
      'Muchos clientes pagan apenas ven el césped recién cortado. Manda la factura ese mismo día y pon tu usuario exacto de Venmo o Cash App para que nadie tenga que escribirte para preguntar.',
    proIntro:
      'Si tienes una ruta fija, Pro te quita lo repetitivo: la factura mensual sale sola y PaidQuick manda el recordatorio cuando alguien se atrasa.',
    proFeatures: [
      'Facturas recurrentes para clientes semanales o mensuales',
      'Recordatorios de pago automáticos, para que no tengas que cobrar tú',
      'Un enlace de factura en línea con botones para pagar con un toque',
      'Seguimiento de pagos para ver quién de tu ruta todavía debe',
    ],
    faq: [
      {
        question: '¿Cobro por corte o por mes?',
        answer:
          'Las dos formas funcionan. Por corte es sencillo para clientes de una sola vez. Por mes funciona para rutas fijas; anota la fecha de cada visita en la factura.',
      },
      {
        question: '¿Puedo poner mi Cash App o Venmo en la factura?',
        answer:
          'Sí. En la herramienta gratis agregas tus datos de Venmo, Cash App, PayPal o Zelle y salen impresos en el PDF. PaidQuick no se queda con nada; la app de pagos puede tener sus propios cargos.',
      },
      {
        question: '¿Tengo que registrarme?',
        answer:
          'No. Abres la herramienta, llenas la factura y descargas el PDF. Solo necesitas cuenta si quieres funciones de Pro como facturas recurrentes o recordatorios.',
      },
      {
        question: '¿Puedo mandar la factura en inglés a un cliente que no habla español?',
        answer:
          'Sí. Tú puedes usar la herramienta en español y hacer la factura en inglés o en español, según lo que entienda mejor tu cliente.',
      },
    ],
    template: {
      label: 'Plantilla de factura para cuidado de césped',
      href: '/es/plantilla-factura/cuidado-de-cesped',
    },
    more: [
      {
        label: 'Plantilla de cotización para cuidado de césped',
        href: '/es/plantilla-cotizacion/cuidado-de-cesped',
      },
    ],
  },
  'lavado-a-presion': {
    slug: 'lavado-a-presion',
    twinSlug: 'pressure-washing',
    trade: 'Lavado a presión',
    h1: 'App de facturas gratis para lavado a presión',
    metaTitle: 'App de facturas gratis para lavado a presión | PaidQuick',
    metaDescription:
      'Factura tus trabajos de lavado a presión desde el lugar. Anota cada superficie, agrega Venmo, Cash App o Zelle y manda el PDF gratis. Sin registrarte.',
    intro: [
      'Un trabajo de lavado a presión casi siempre es una sola visita, y muchas veces el dueño está ahí cuando terminas. Es el mejor momento para cobrar, y el peor para no tener cómo hacer la factura.',
      'Con PaidQuick haces la factura en tu celular antes de recoger las mangueras: driveway, banqueta, paredes y cualquier tratamiento en líneas separadas, tus datos de pago al final y un PDF que mandas por mensaje o correo ahí mismo. Gratis y sin registrarte.',
    ],
    situations: [
      {
        title: 'Varias superficies en una visita',
        body: 'Pon cada superficie en su propia línea. Si el cliente agrega el patio de atrás, aparece como un extra aprobado y no como una sorpresa en el total.',
      },
      {
        title: 'Por pie cuadrado o precio fijo',
        body: 'Si cobraste por pie cuadrado, pon el tamaño en la descripción. Si tienes un cobro mínimo, dilo. Así el cliente entiende de dónde sale el número.',
      },
      {
        title: 'Administradores de propiedades',
        body: 'Agrega la dirección y el número de orden de trabajo si te lo dieron. Esos clientes suelen pagar a plazo, así que pon una fecha de vencimiento real.',
      },
    ],
    lineItems: esLineItems('lavado-a-presion'),
    lineItemsNote: ES_SAMPLE_NOTE,
    paymentTip:
      'Pregunta cómo te van a pagar cuando das el precio, no al final. Si es Zelle, revisa que el correo o teléfono en tu factura sea el de tu cuenta del banco, deja que paguen mientras sigues ahí y confirma en tu app antes de irte.',
    proIntro:
      'En trabajos grandes, como lavar toda la casa o el techo, Pro te ayuda: mandas una cotización, cobras un depósito antes de llegar y la conviertes en factura al terminar.',
    proFeatures: [
      'Cotizaciones que el cliente aprueba, con depósito opcional',
      'Botones para pagar con un toque en el enlace de la factura',
      'Pagos con tarjeta a través de tu propia cuenta de Stripe',
      'Recordatorios automáticos para clientes que pagan después',
    ],
    faq: [
      {
        question: '¿Puedo hacer la factura en el lugar del trabajo?',
        answer:
          'Sí. La herramienta gratis funciona en el navegador de tu celular. Llenas las superficies y los montos, descargas el PDF y se lo mandas al cliente antes de irte.',
      },
      {
        question: '¿Pongo cada superficie por separado?',
        answer:
          'Ayuda mucho. Líneas separadas para el driveway, la banqueta, las paredes o el deck hacen que el total sea fácil de revisar.',
      },
      {
        question: '¿Cómo cobro un depósito en un trabajo grande?',
        answer:
          'Con Pro mandas una cotización que pide depósito antes del trabajo y el depósito confirmado pasa a la factura final. En el plan gratis, manda una factura aparte por el depósito; en la factura final escribe en las notas de pago el total del trabajo, el depósito recibido y el saldo (en la factura gratis las líneas no pueden ser negativas).',
      },
    ],
    template: {
      label: 'Plantilla de factura para lavado a presión',
      href: '/es/plantilla-factura/lavado-a-presion',
    },
    more: [
      {
        label: 'Plantilla de cotización para lavado a presión',
        href: '/es/plantilla-cotizacion/lavado-a-presion',
      },
    ],
  },
  limpieza: {
    slug: 'limpieza',
    twinSlug: 'cleaning',
    trade: 'Limpieza',
    h1: 'App de facturas gratis para limpieza de casas',
    metaTitle: 'App de facturas gratis para limpieza de casas | PaidQuick',
    metaDescription:
      'Facturas gratis para limpieza de casas y negocios de limpieza. Cobra limpiezas regulares, profundas y extras, agrega Venmo, Cash App o Zelle. Sin registrarte.',
    intro: [
      'Muchas clientas de limpieza son fijas: la misma casa cada semana o cada dos semanas, a veces sin nadie en casa. Terminas, cierras con llave y la factura tiene que hablar por ti.',
      'PaidQuick te da una forma gratis de mandar facturas claras desde el celular: la dirección, la fecha, el tipo de limpieza, los extras y cómo pagarte por Venmo, Cash App, PayPal o Zelle. Sin cuenta y sin pago mensual para la herramienta básica.',
    ],
    situations: [
      {
        title: 'Limpiezas recurrentes',
        body: 'Di qué visitas cubre la factura y cada cuánto vas. Si te pagan por visita, una factura corta por limpieza está bien; si te pagan al mes, anota las fechas.',
      },
      {
        title: 'Limpiezas profundas y de mudanza',
        body: 'Cuestan más que una limpieza normal, así que describe qué incluye: qué cuartos, dentro de los electrodomésticos, zócalos. El cliente paga más rápido cuando ve en qué se fue el dinero extra.',
      },
      {
        title: 'Extras y productos',
        body: 'Dentro del horno, dentro del refri, ventanas por dentro, lavar ropa. Cada extra acordado va en su línea; los productos van aparte solo si así los cobraste.',
      },
    ],
    lineItems: esLineItems('limpieza'),
    lineItemsNote: ES_SAMPLE_NOTE,
    paymentTip:
      'Cuando el cliente no está, la factura es lo único que ve. Mándala justo al cerrar la puerta, con tus datos de Zelle o Venmo impresos, para que pagar le tome menos de un minuto.',
    proIntro:
      'Si casi todas tus clientas son semanales o cada dos semanas, Pro manda sus facturas solas en la fecha que elijas y les recuerda a las que se olvidan.',
    proFeatures: [
      'Facturas recurrentes para clientes fijos',
      'Recordatorios de pago automáticos',
      'Botones para pagar con un toque en el enlace de la factura',
      'Una lista sencilla de quién pagó y quién no',
    ],
    faq: [
      {
        question: '¿Qué lleva una factura de limpieza de casas?',
        answer:
          'Tu nombre o el de tu negocio, el cliente y la dirección, la fecha, el tipo de limpieza, los extras, el total, la fecha de pago y cómo pagarte.',
      },
      {
        question: '¿Puedo mandar la factura en inglés?',
        answer:
          'Sí. Puedes hacer la factura en inglés o en español y mandarle a cada cliente la versión que mejor entienda.',
      },
      {
        question: '¿De verdad es gratis?',
        answer:
          'Sí. Hacer y descargar facturas es gratis, sin límite y sin registrarte. Pro es opcional y agrega facturas recurrentes y recordatorios.',
      },
    ],
    template: {
      label: 'Plantilla de factura para limpieza',
      href: '/es/plantilla-factura/limpieza',
    },
    more: [
      {
        label: 'Plantilla de cotización para limpieza',
        href: '/es/plantilla-cotizacion/limpieza',
      },
    ],
  },
  handyman: {
    slug: 'handyman',
    twinSlug: 'handyman',
    trade: 'Handyman',
    h1: 'App de facturas gratis para handyman',
    metaTitle: 'App de facturas gratis para handyman y reparaciones | PaidQuick',
    metaDescription:
      'Haz facturas de handyman desde tu celular, gratis. Pon cada reparación, piezas y mano de obra en su línea, agrega Venmo, Cash App o Zelle. Sin registrarte.',
    intro: [
      'Una visita de handyman casi nunca es una sola cosa. Llegaste por una llave que gotea y terminaste ajustando dos puertas de gabinete, tapando un hoyo y cambiando un apagador. Si todo eso se vuelve un solo número, el cliente tiene que creerte las cuentas.',
      'Con PaidQuick pones cada reparación en su propia línea, separas piezas de mano de obra y terminas con tus datos de pago en el PDF. Lo haces desde la troca antes del siguiente trabajo, gratis y sin crear cuenta.',
    ],
    situations: [
      {
        title: 'Listas de pendientes',
        body: 'Una línea por tarea, con el cuarto o la pieza: "Cambiar cartucho de llave del baño", "Ajustar dos bisagras de la cocina". Se lee igual que la lista que te dio el cliente.',
      },
      {
        title: 'Piezas que compraste',
        body: 'Pon las piezas o materiales en su propia línea. Guarda el recibo; el cliente puede preguntar y te respalda el número.',
      },
      {
        title: 'Trabajo extra en el momento',
        body: 'Si el cliente pide algo nuevo durante la visita, márcalo como extra aprobado. Si cobras por hora o precio fijo, escribe cuál usaste.',
      },
    ],
    lineItems: esLineItems('handyman'),
    lineItemsNote:
      'Rangos de ejemplo de nuestra plantilla de handyman, no son cotizaciones. Tu tarifa, el trabajo y las reglas de tu zona deciden el precio real.',
    paymentTip:
      'En reparaciones chicas, pide el pago antes de irte. Enséñale la factura en tu celular, deja que pague por Zelle o Cash App y espera a que el pago aparezca en tu propia app, no solo en su pantalla.',
    proIntro:
      'En trabajos más grandes, donde compras material antes, Pro te deja mandar una cotización con depósito para no pagar las piezas de tu bolsa.',
    proFeatures: [
      'Cotizaciones con depósito para reparaciones grandes',
      'Pagos con tarjeta a través de tu propia cuenta de Stripe',
      'Un enlace de factura en línea con botones para pagar con un toque',
      'Recordatorios automáticos y seguimiento de pagos',
    ],
    faq: [
      {
        question: '¿Cobro por hora o por trabajo?',
        answer:
          'Las dos son comunes. Uses la que uses, dilo en la factura: "2 horas a tu tarifa" o "Precio fijo: cambiar llave". Mezclarlas sin explicar es lo que confunde.',
      },
      {
        question: '¿Cómo pongo los materiales?',
        answer:
          'En su propia línea, con una descripción corta, separados de la mano de obra. Guarda tus recibos por si el cliente pregunta.',
      },
      {
        question: '¿Me pueden pagar con tarjeta?',
        answer:
          'En el plan gratis la factura muestra tus datos de Venmo, Cash App, PayPal o Zelle. Con Pro conectas tu propia cuenta de Stripe para que te paguen con tarjeta desde el enlace.',
      },
    ],
    template: {
      label: 'Plantilla de factura para handyman',
      href: '/es/plantilla-factura/handyman',
    },
    more: [],
  },
  pintura: {
    slug: 'pintura',
    twinSlug: 'painting',
    trade: 'Pintura',
    h1: 'App de facturas gratis para pintores',
    metaTitle: 'App de facturas gratis para pintores | PaidQuick',
    metaDescription:
      'Facturas gratis para pintores. Cobra depósito, avances y saldo final por cuarto o etapa, agrega Venmo, Cash App o Zelle y manda el PDF. Sin registrarte.',
    intro: [
      'Un trabajo de pintura dura varios días, cuesta más que la mayoría de los servicios del hogar y hay que comprar pintura antes de la primera mano. Por eso muchos pintores cobran por etapas: un depósito, a veces un avance y el saldo final.',
      'PaidQuick te ayuda a que cada factura quede clara. Márcala como depósito, avance o final, divide el trabajo por cuarto o pared, pon los materiales aparte y tus datos de pago en el PDF. La herramienta es gratis y sin registrarte.',
    ],
    situations: [
      {
        title: 'Depósito, avance y final',
        body: 'Pon la etapa en el título o en la primera línea, por ejemplo "Saldo final: pintura interior". En la factura final, muestra el total, el depósito ya pagado y el saldo para que quede claro.',
      },
      {
        title: 'Cuarto por cuarto',
        body: 'Una línea por cuarto, fachada o etapa se revisa más fácil que una sola línea de "pintura interior", sobre todo si el cliente camina la casa con la factura en la mano.',
      },
      {
        title: 'Preparación y cambios',
        body: 'Resanar, lijar y poner primer es trabajo real; anótalo para que no parezca relleno. Si el cliente agregó un cuarto o cambió de color, menciona ese cambio.',
      },
    ],
    lineItems: esLineItems('pintura'),
    lineItemsNote: ES_SAMPLE_NOTE,
    paymentTip:
      'Para el depósito, manda la factura cuando el cliente apruebe el precio y espera a que llegue el pago antes de comprar pintura. Para el saldo final, revisen juntos el trabajo y manda la factura mientras los dos están contentos con el resultado.',
    proIntro:
      'Pro está hecho para cómo se cobra la pintura: mandas una cotización con depósito, el cliente la aprueba y la conviertes en la factura final sin volver a escribir todo.',
    proFeatures: [
      'Cotizaciones con depósito',
      'Convierte una cotización aprobada en factura',
      'Pagos con tarjeta a través de tu propia cuenta de Stripe',
      'Seguimiento de pagos entre el depósito y la factura final',
    ],
    faq: [
      {
        question: '¿Cuánto depósito debe pedir un pintor?',
        answer:
          'No hay una sola regla; depende del trabajo, del costo de los materiales y de las reglas donde trabajas. Lo que elijas, ponlo por escrito antes de empezar y réstalo en la factura final.',
      },
      {
        question: '¿La pintura va en su propia línea?',
        answer:
          'Casi siempre sí. Separar pintura y materiales de la mano de obra ayuda al cliente a entender el total.',
      },
      {
        question: '¿Puedo hacer una factura por cada etapa?',
        answer:
          'Sí. Haz una factura para el depósito, otra para el avance si lo hay y otra para el saldo final, y ponle nombre claro a cada una.',
      },
    ],
    template: { label: 'Plantilla de factura para pintura', href: '/es/plantilla-factura/pintura' },
    more: [
      {
        label: 'Plantilla de cotización para pintura',
        href: '/es/plantilla-cotizacion/pintura',
      },
    ],
  },
  jardineria: {
    slug: 'jardineria',
    twinSlug: 'landscaping',
    trade: 'Jardinería',
    h1: 'App de facturas gratis para jardinería',
    metaTitle: 'App de facturas gratis para jardinería y paisajismo | PaidQuick',
    metaDescription:
      'Facturas gratis de jardinería para mantenimiento y proyectos. Anota plantas, mulch y mano de obra, agrega Venmo, Cash App o Zelle y manda el PDF. Sin registrarte.',
    intro: [
      'En jardinería casi siempre hay dos tipos de cobro a la vez: el mantenimiento que se repite cada mes y los proyectos, como jardineras nuevas, pasto o plantas, donde compras un montón de material antes de cobrar.',
      'PaidQuick maneja los dos desde tu celular. Cobra un mes de mantenimiento con las fechas de cada visita, o un proyecto con plantas, mulch, tierra y mano de obra en líneas separadas. Tus datos de Venmo, Cash App, PayPal o Zelle salen en el PDF. Gratis, sin límite y sin registrarte.',
    ],
    situations: [
      {
        title: 'Cuentas de mantenimiento',
        body: 'Muestra el periodo y las visitas que cubre. Si el cliente aprobó un extra en el mes, ponlo en su propia línea en lugar de subir el precio mensual.',
      },
      {
        title: 'Proyectos de instalación',
        body: 'Anota las plantas por tipo y cantidad, el mulch o la tierra por yarda, y la mano de obra aparte. Una factura detallada se aprueba más fácil y se discute menos.',
      },
      {
        title: 'Material comprado por adelantado',
        body: 'En proyectos con mucho material, pide un depósito primero y réstalo en la factura final.',
      },
    ],
    lineItems: esLineItems('jardineria'),
    lineItemsNote:
      'Rangos de ejemplo de nuestra plantilla de jardinería, no son cotizaciones. El tamaño del jardín, la temporada, los materiales y tu zona cambian el precio real.',
    paymentTip:
      'A los clientes de mantenimiento mándales la factura el mismo día cada mes para que se vuelva costumbre. En los proyectos, manda la factura final cuando revisen el trabajo juntos, con tus datos de pago para que paguen ahí mismo.',
    proIntro:
      'Pro le sirve al jardinero que tiene rutas y proyectos: facturas recurrentes para el mantenimiento y cotizaciones con depósito para las instalaciones.',
    proFeatures: [
      'Facturas recurrentes para cuentas de mantenimiento',
      'Cotizaciones con depósito para proyectos de plantas e instalación',
      'Recordatorios automáticos para los que pagan tarde',
      'Botones para pagar con un toque en el enlace de la factura',
    ],
    faq: [
      {
        question: '¿Cómo cobro los materiales de jardinería?',
        answer:
          'Pon cada material en su línea con cantidad, como plantas por pieza o mulch por yarda cúbica, y la mano de obra aparte.',
      },
      {
        question: '¿En qué se diferencia de la página de cuidado de césped?',
        answer:
          'El cuidado de césped es sobre todo corte recurrente. La jardinería suma proyectos con materiales, donde los depósitos y el detalle importan más.',
      },
      {
        question: '¿Sirve para clientes comerciales?',
        answer:
          'Sí. Agrega el nombre de la propiedad y el número de orden si te lo dan, y pon la fecha de vencimiento según el plazo que acordaron.',
      },
    ],
    template: {
      label: 'Plantilla de factura para jardinería',
      href: '/es/plantilla-factura/jardineria',
    },
    more: [{ label: 'App de facturas para cuidado de césped', href: '/es/para/cuidado-de-cesped' }],
  },
  contratistas: {
    slug: 'contratistas',
    twinSlug: 'contractors',
    trade: 'Contratistas',
    h1: 'App de facturas gratis para contratistas',
    metaTitle: 'App de facturas gratis para contratistas | PaidQuick',
    metaDescription:
      'Una app de facturas gratis para contratistas. Separa mano de obra y materiales, cobra depósitos y cambios, agrega Venmo, Cash App o Zelle y manda el PDF.',
    intro: [
      'El contratista pequeño maneja números más grandes que la mayoría: materiales comprados por adelantado, trabajos que duran semanas y cambios que el cliente pide a medio camino. Una factura vaga en un trabajo así es la forma más rápida de que el pago se atore.',
      'PaidQuick te da una forma gratis y fácil desde el celular de mandar facturas que se sostienen: mano de obra y materiales separados, cambios con nombre, depósitos marcados como ya pagados y tus datos de pago en el PDF. Sin registrarte para la herramienta gratis.',
    ],
    situations: [
      {
        title: 'Mano de obra y materiales',
        body: 'Ponlos en líneas separadas. El cliente, y quien te ayude con los impuestos, ve qué fue trabajo y qué fue material.',
      },
      {
        title: 'Órdenes de cambio',
        body: 'Cuando el cliente aprueba trabajo extra, dale su propia línea con el nombre del cambio y cuándo se aprobó. No lo metas en el precio original.',
      },
      {
        title: 'Depósitos y cobros por avance',
        body: 'Ponle nombre a cada factura: depósito, avance o saldo final, y muestra lo que ya se pagó para que el saldo nunca sea sorpresa.',
      },
    ],
    lineItems: [
      { label: 'Mano de obra: estructura e instalación', example: '16 horas × tu tarifa por hora' },
      { label: 'Materiales (según recibos)', example: '1 partida × monto acordado' },
      { label: 'Cambio #1: repisas extra en el clóset', example: '1 partida × precio acordado' },
      {
        label: 'Saldo final después del depósito (di el monto del depósito en la línea)',
        example: '1 partida × saldo pendiente',
      },
    ],
    lineItemsNote:
      'Es un ejemplo de formato, no de precios. Usa las tarifas y montos de tu acuerdo por escrito y sigue las reglas de licencias o contratos que apliquen donde trabajas.',
    paymentTip:
      'Los pagos grandes por Zelle o por una app pueden toparse con límites diarios o por pago que dependen del banco o la cuenta del cliente. Acuerden desde el principio cómo se va a pagar un saldo grande y, para montos altos, considera el pago con tarjeta a través de tu propia cuenta de Stripe.',
    proIntro:
      'Pro está hecho para trabajos que se cobran por partes: cotizaciones que el cliente aprueba, un depósito antes de empezar y un registro claro de lo que ya se pagó.',
    proFeatures: [
      'Cotizaciones con depósito que el cliente aprueba en línea',
      'Pagos con tarjeta a través de tu propia cuenta de Stripe',
      'Seguimiento de pagos entre depósitos y facturas finales',
      'Recordatorios automáticos de saldos vencidos',
    ],
    faq: [
      {
        question: '¿Qué debe llevar la factura de un contratista?',
        answer:
          'Tus datos y los del cliente, la dirección del trabajo, número y fechas de la factura, mano de obra y materiales separados, órdenes de cambio, depósitos pagados, el saldo y cómo pagar.',
      },
      {
        question: '¿Cómo muestro el depósito en la factura final?',
        answer:
          'Muestra el total del trabajo, el depósito recibido (fecha y método) y el saldo pendiente. En la factura gratis de PaidQuick las líneas no pueden ser negativas: escribe esos montos en las notas de pago y cobra el saldo. Con Pro registras el depósito y el saldo se actualiza solo.',
      },
      {
        question: '¿PaidQuick es un sistema de contabilidad para construcción?',
        answer:
          'No. Es una herramienta sencilla de facturas para contratistas pequeños. Si necesitas costos por obra, nómina o trámites de gravámenes, usa un sistema especializado o un profesional.',
      },
    ],
    more: [{ label: 'Plantillas de factura por oficio', href: '/es/plantillas' }],
  },
  'detallado-de-autos': {
    slug: 'detallado-de-autos',
    twinSlug: 'mobile-detailing',
    trade: 'Detallado de autos',
    h1: 'App gratis de facturas para detallado de autos',
    metaTitle: 'Facturas gratis para detallado móvil de autos | PaidQuick',
    metaDescription:
      'Factura tus trabajos de detallado en la entrada del cliente. Paquetes y extras por línea, tu Venmo, Cash App o Zelle, y un PDF gratis. Sin registro.',
    intro: [
      'El detallado móvil se hace en la casa o el trabajo del cliente, y casi siempre sale a revisar el carro apenas terminas. Ese momento es cuando está más contento y más listo para pagar.',
      'Con PaidQuick haces la factura en tu teléfono mientras se seca el último panel: el paquete, cada extra en su propia línea, el vehículo y tus datos de Venmo, Cash App, PayPal o Zelle en el PDF. Es gratis y no necesitas cuenta.',
    ],
    situations: [
      {
        title: 'Paquete más extras',
        body: 'Pon el paquete en una línea y cada extra (pelo de mascota, olores, faros, motor) en otra. Los extras escondidos en un solo total son lo primero que el cliente pregunta.',
      },
      {
        title: 'Varios vehículos',
        body: 'Si detallas dos carros en la misma casa, anota cada uno con año, marca o color para que se vea qué se hizo a cada uno.',
      },
      {
        title: 'Cargos por condición',
        body: 'Si un carro tomó más tiempo por tierra, arena o pelo de mascota, dilo en la factura y, mejor aún, avísalo antes de empezar.',
      },
    ],
    lineItems: esLineItems('detallado-de-autos'),
    lineItemsNote: ES_SAMPLE_NOTE,
    paymentTip:
      'Dile al cliente cómo cobras cuando reserva y envía la factura mientras revisan el carro juntos. Con tu usuario exacto de Venmo, Cash App o Zelle en la factura, casi todos pagan en ese momento.',
    proIntro:
      'Para recubrimientos cerámicos o corrección de pintura, pide un depósito antes de apartar el día. Con Pro envías una cotización que el cliente aprueba, cobras el depósito y le recuerda si se atrasa con el saldo.',
    proFeatures: [
      'Cotizaciones que el cliente aprueba, con depósito opcional',
      'Un enlace de factura con botones para pagar con tus apps',
      'Recordatorios de pago automáticos, para que no tengas que perseguir a nadie',
      'Seguimiento de pagos para ver quién todavía te debe',
    ],
    faq: [
      {
        question: '¿Puedo enviar la factura antes de irme?',
        answer:
          'Sí. La herramienta gratis funciona en el navegador de tu teléfono. Llénala, descarga el PDF y envíalo por mensaje o correo ahí mismo.',
      },
      {
        question: '¿Los extras van en líneas separadas?',
        answer:
          'Sí. Una línea por extra hace que el total sea fácil de revisar y muestra exactamente qué trabajo adicional hiciste.',
      },
      {
        question: '¿Necesito registrarme?',
        answer:
          'No. Las facturas son gratis y sin registro. Solo necesitas cuenta para funciones Pro como depósitos y recordatorios.',
      },
    ],
    template: {
      label: 'Plantilla de factura para detallado de autos',
      href: '/es/plantilla-factura/detallado-de-autos',
    },
    more: [{ label: 'Plantillas de factura por oficio', href: '/es/plantillas' }],
  },
  mudanzas: {
    slug: 'mudanzas',
    twinSlug: 'moving',
    trade: 'Mudanzas',
    h1: 'App gratis de facturas para mudanzas',
    metaTitle: 'Facturas gratis para mudanzas y fletes pequeños | PaidQuick',
    metaDescription:
      'Facturas gratis para mudanzas: horas, ayudantes, camión y materiales, con tu Venmo, Cash App o Zelle y un PDF al terminar. Sin registro.',
    intro: [
      'Una mudanza es un día largo que termina con un cliente cansado y un camión que tiene que irse. Si la factura no está lista cuando entra la última caja, el pago muchas veces espera hasta la otra semana.',
      'Con PaidQuick armas la factura en tu teléfono durante el trabajo: horas del equipo, tiempo del camión, escaleras, cajas y plástico, y tus datos de pago al final. Es gratis y sin registro.',
    ],
    situations: [
      {
        title: 'Trabajos por hora',
        body: 'Escribe la hora de inicio, la de fin y cuántos ayudantes fueron. Si el cliente ve 3 personas de 8:00 a 1:30, no hay discusión sobre el total.',
      },
      {
        title: 'Extras del día',
        body: 'Escaleras, un piano, una parada extra o materiales usados van en su propia línea. Acuérdalos antes de hacerlos y anótalos tal como los acordaron.',
      },
      {
        title: 'Depósito para apartar la fecha',
        body: 'Tus fechas son tu inventario. Cobra un depósito para apartar el día y réstalo en la factura final para que el saldo quede claro.',
      },
    ],
    lineItems: esLineItems('mudanzas'),
    lineItemsNote: ES_SAMPLE_NOTE,
    paymentTip:
      'Acuerda cómo te van a pagar cuando reservan y envía la factura antes de que salga el camión. Pide que paguen mientras sigues ahí y revisa tu app antes de irte.',
    proIntro:
      'Pro está hecho para el depósito: envías una cotización, el cliente la aprueba y paga un depósito para apartar la fecha, y el día de la mudanza cobras el saldo.',
    proFeatures: [
      'Cotizaciones que el cliente aprueba, con depósito opcional',
      'Un enlace de factura con botones para pagar con tus apps',
      'Recordatorios de pago automáticos para saldos atrasados',
      'Seguimiento de pagos para ver quién todavía te debe',
    ],
    faq: [
      {
        question: '¿Cómo facturo una mudanza por hora?',
        answer:
          'Anota cuántos ayudantes, la hora de inicio y fin y la tarifa por hora, y los extras en líneas aparte. Así el total es fácil de revisar.',
      },
      {
        question: '¿Puedo cobrar un depósito para apartar la fecha?',
        answer:
          'Con Pro puedes enviar una cotización que pide depósito. En el plan gratis, envía una factura aparte por el depósito y réstalo en la factura final.',
      },
      {
        question: '¿PaidQuick sirve para licencias o seguros de mudanza?',
        answer:
          'No. Es una herramienta sencilla de facturas. Las reglas de licencias y seguros dependen de tu estado; consúltalas con la agencia correspondiente.',
      },
    ],
    template: {
      label: 'Plantilla de factura para mudanzas',
      href: '/es/plantilla-factura/mudanzas',
    },
    more: [{ label: 'Plantillas de factura por oficio', href: '/es/plantillas' }],
  },
  'aire-acondicionado': {
    slug: 'aire-acondicionado',
    twinSlug: 'hvac',
    trade: 'Aire acondicionado',
    h1: 'App gratis de facturas para aire acondicionado (HVAC)',
    metaTitle: 'Facturas gratis para técnicos de aire acondicionado | PaidQuick',
    metaDescription:
      'Facturas gratis para técnicos de aire acondicionado: visita, piezas y mano de obra por separado, con tu Venmo, Cash App o Zelle. Sin registro.',
    intro: [
      'Una visita de aire acondicionado tiene tres partes que el cliente quiere entender: cuánto cuesta que vayas, qué piezas cambiaste y cuánto tiempo trabajaste. Cuando todo va en un solo número, empiezan las preguntas.',
      'Con PaidQuick un técnico independiente hace una factura clara: la visita o diagnóstico, cada pieza, la mano de obra y tus datos de Venmo, Cash App, PayPal o Zelle en el PDF. Es gratis y sin registro.',
    ],
    situations: [
      {
        title: 'Cargo por visita o diagnóstico',
        body: 'Pon el cargo por visita en su propia línea y aclara si se descuenta de la reparación. El cliente acepta un cargo que le explicaste antes.',
      },
      {
        title: 'Piezas y mano de obra',
        body: 'Anota cada pieza (capacitor, contactor, refrigerante) aparte de la mano de obra. Así el cliente ve qué se cambió y tú tienes el historial si el equipo vuelve a fallar.',
      },
      {
        title: 'Mantenimiento y visitas repetidas',
        body: 'En los mantenimientos de temporada, anota la visita y el equipo revisado. Un historial claro hace que la próxima visita sea un sí fácil.',
      },
    ],
    lineItems: esLineItems('aire-acondicionado'),
    lineItemsNote: ES_SAMPLE_NOTE,
    paymentTip:
      'El cliente está más dispuesto a pagar cuando ya sale el aire frío. Envía la factura antes de irte, con tus datos de pago impresos.',
    proIntro:
      'Para cambios de equipo y reparaciones grandes, con Pro envías una cotización que el cliente aprueba, cobras un depósito antes de pedir el equipo y le recuerda si se atrasa con el saldo.',
    proFeatures: [
      'Cotizaciones que el cliente aprueba, con depósito opcional',
      'Botones para pagar en un enlace de factura que el cliente abre en su teléfono',
      'Pagos con tarjeta a través de tu propia cuenta de Stripe',
      'Recordatorios automáticos para clientes que pagan después',
    ],
    faq: [
      {
        question: '¿El cargo por diagnóstico va en una línea aparte?',
        answer:
          'Sí. Una línea aparte, con una nota si se descuenta de la reparación, evita casi todas las preguntas sobre el total.',
      },
      {
        question: '¿Puedo cobrar un depósito antes de pedir un equipo nuevo?',
        answer:
          'Con Pro puedes enviar una cotización que pide depósito. En el plan gratis, envía una factura aparte por el depósito y réstalo en la factura final.',
      },
      {
        question: '¿PaidQuick es un sistema para empresas de servicio?',
        answer:
          'No. Es una herramienta sencilla de facturas y cotizaciones para técnicos pequeños. Si necesitas despacho o inventario, usa un sistema especializado.',
      },
    ],
    template: {
      label: 'Plantilla de factura para aire acondicionado',
      href: '/es/plantilla-factura/aire-acondicionado',
    },
    more: [{ label: 'Plantillas de factura por oficio', href: '/es/plantillas' }],
  },
};

export const tradeLandingSlugs = Object.keys(tradeLandingPages) as TradeLandingSlug[];
export const spanishTradeLandingSlugs = Object.keys(
  spanishTradeLandingPages,
) as SpanishTradeLandingSlug[];

export function tradeLandingPage(slug: string): TradeLandingPage | null {
  return tradeLandingPages[slug as TradeLandingSlug] ?? null;
}

export function spanishTradeLandingPage(slug: string): TradeLandingPage | null {
  return spanishTradeLandingPages[slug as SpanishTradeLandingSlug] ?? null;
}

export const tradeLandingPath = (slug: string) => `/for/${slug}`;
export const spanishTradeLandingPath = (slug: string) => `/es/para/${slug}`;

/** hreflang pairs for a trade page; English is x-default. */
export function tradeLandingLanguages(enSlug: string, esSlug: string): Record<string, string> {
  return {
    'en-US': tradeLandingPath(enSlug),
    'es-US': spanishTradeLandingPath(esSlug),
    'x-default': tradeLandingPath(enSlug),
  };
}
