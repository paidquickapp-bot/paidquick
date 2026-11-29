// @polsia:user-owned — content for PaidQuick's trade-specific invoice template pages.

export type InvoiceTemplateSlug =
  | 'lawn-care'
  | 'cleaning'
  | 'painting'
  | 'pressure-washing'
  | 'handyman'
  | 'landscaping'
  | 'roofing'
  | 'hvac'
  | 'plumbing'
  | 'junk-removal'
  | 'pool-cleaning'
  | 'mobile-detailing'
  | 'electrician'
  | 'general-contractor'
  | 'tree-service'
  | 'flooring'
  | 'moving'
  | 'pest-control'
  | 'carpentry'
  | 'fencing'
  | 'drywall'
  | 'appliance-repair'
  | 'photography'
  | 'dog-grooming';

export type InvoiceTemplatePage = {
  slug: InvoiceTemplateSlug;
  trade: string;
  eyebrow: string;
  title: string;
  description: string;
  intro: string;
  details: string[];
  lineItems: { label: string; example: string }[];
  terms: string;
  faq: { question: string; answer: string }[];
  relatedTrades?: InvoiceTemplateSlug[];
  priceContext?: string;
  /** Visible H1. Defaults to the title without the brand suffix. */
  h1?: string;
  /** Short hero summary shown above the fold; `intro` stays in the article body. */
  lead?: string;
  /** Optional upgraded-page sections (trade template upgrade, Nov 2026). Rendered only when set. */
  whatToInclude?: { heading: string; items: { label: string; body: string }[] };
  workedExample?: InvoiceTemplateWorkedExample;
  depositTips?: { heading: string; paragraphs: string[] };
  changeOrderTips?: { heading: string; paragraphs: string[] };
};

/** One example job shown as a finished invoice, labeled "Example job" on the page. */
export type InvoiceTemplateWorkedExample = {
  heading: string;
  intro: string;
  lines: { description: string; quantity: string; rate: string; amount: string }[];
  total: string;
  notes: string;
  takeaways: string[];
};

export const invoiceTemplatePages: Record<InvoiceTemplateSlug, InvoiceTemplatePage> = {
  'lawn-care': {
    slug: 'lawn-care',
    trade: 'Lawn care',
    eyebrow: 'PaidQuick / trade template',
    title: 'Lawn Care Invoice Template: Free PDF, No Signup | PaidQuick',
    h1: 'Free Lawn Care Invoice Template',
    lead: 'Bill mowing visits, cleanups and materials on one clear invoice, add your Venmo, Cash App, PayPal or Zelle, and download the PDF free. No signup or account.',
    description:
      'Free lawn care invoice template: what to put on it, a worked $425 fall cleanup + monthly mowing example, deposit and change-order tips, and a free invoice maker. No signup.',
    intro:
      'A lawn care invoice should make recurring maintenance and one-time outdoor work easy to review. Put the property address or service location near the top, then identify the visit date or billing period. Itemize mowing, edging, trimming, clean-up, seasonal work, materials, and any approved add-ons instead of combining everything into one vague total. Include your business name, contact details, the client name, invoice number, issue date, due date, subtotal, applicable tax, and total amount due.',
    details: [
      'For recurring routes, say exactly which visits the invoice covers and how often the service is scheduled. For a one-time job, describe the completed work and the property or area serviced so the client can match the invoice to the job.',
      'If you supplied mulch, fertilizer, plants, disposal, or other materials, list the material and quantity separately. Note weather-related rescheduling or client-approved extra work in the notes so the record stays understandable after the visit.',
    ],
    lineItems: [
      { label: 'Biweekly mowing service', example: '2 visits × $55.00 = $110.00' },
      { label: 'Shrub trimming', example: '1 service × $85.00 = $85.00' },
      { label: 'Mulch installation', example: '4 cubic yards × $48.00 = $192.00' },
      { label: 'Green-waste removal', example: '1 load × $35.00 = $35.00' },
    ],
    terms:
      "Choose payment terms that match your agreement, such as due on receipt, Net 7, or Net 15, and put the actual due date on the invoice. State how the client can pay and what reference to include. If a recurring client has a standing payment arrangement, repeat the service period and due date on every invoice. PaidQuick doesn't add any fees to this free invoice maker; your selected payment provider may have its own terms or charges.",
    faq: [
      {
        question: 'Should a lawn care invoice include the property address?',
        answer:
          'Yes. Including the service address or property name helps clients identify the work, especially when they manage more than one location.',
      },
      {
        question: 'Can I invoice recurring lawn maintenance?',
        answer:
          'Yes. List the covered dates or visits, the agreed frequency, and any approved extras so the recurring charge is easy to verify. On the free invoice you make a new invoice each billing period; with PaidQuick Pro, recurring invoices can be set up on a weekly, monthly or custom schedule.',
      },
      {
        question: 'Should I bill lawn customers per visit or per month?',
        answer:
          'Either works if the invoice matches what you agreed. Per visit: list each mowing date. Monthly: name the month and how many visits it includes, so a client can check it against the calendar.',
      },
      {
        question: 'What if a mowing visit was skipped because of rain?',
        answer:
          'Bill only the visits you actually did, or note the makeup date if you rescheduled. Free invoice lines cannot be negative, so leave the skipped visit off instead of adding a credit line, and explain it in the notes.',
      },
      {
        question: 'What if the client asks for extra work on the day?',
        answer:
          'Agree on the extra work and its price before you do it, even by text, then add it as its own line marked as an approved extra with the date. With PaidQuick Pro you can send a change order from the estimate that the client approves from a link.',
      },
      {
        question: 'Is the lawn care invoice template free?',
        answer:
          'Yes. The invoice maker is free, needs no signup, and downloads a PDF. Open it from this page and it starts with lawn care sample lines you can edit or delete. PaidQuick does not add fees; your payment app may have its own.',
      },
    ],
    whatToInclude: {
      heading: 'What to put on a lawn care invoice',
      items: [
        {
          label: 'Your business and the client',
          body: 'Business name, phone or email, the client name, and the property address you service. Clients with more than one property need the address to match the bill.',
        },
        {
          label: 'Invoice number and dates',
          body: 'An invoice number, the issue date, and the due date written as a calendar date, not only "Net 7".',
        },
        {
          label: 'The visits or billing period',
          body: 'For a route customer, the month or the exact mowing dates the invoice covers. For a one-time job, the date the work was done.',
        },
        {
          label: 'One line per service',
          body: 'Mowing, edging and blowing on one line; cleanups, trimming, aeration or mulch each on their own line, so the client sees what changed the total.',
        },
        {
          label: 'Materials and haul-off',
          body: 'Mulch, fertilizer, plants, bags or dump fees as their own lines with the quantity, such as 3 cubic yards of mulch or 1 trailer load.',
        },
        {
          label: 'Extras, payments and how to pay you',
          body: 'Approved extras on their own dated lines, any amount already paid, the balance due, and the payment methods you accept (Venmo, Cash App, Zelle, PayPal).',
        },
      ],
    },
    workedExample: {
      heading: 'Worked example: a $425 fall cleanup plus monthly mowing',
      intro:
        'Example job: a lawn care business bills a homeowner for November: four mowing visits on the regular route plus a one-time fall cleanup of leaves in the lawn and beds. Nothing was paid in advance.',
      lines: [
        {
          description: 'Mowing, edging and blowing (Nov 3, 10, 17, 24)',
          quantity: '4 visits',
          rate: '$45.00',
          amount: '$180.00',
        },
        {
          description: 'Fall cleanup: leaves raked and blown from lawn and front beds',
          quantity: '1',
          rate: '$160.00',
          amount: '$160.00',
        },
        {
          description: 'Shrub trimming, front beds',
          quantity: '1',
          rate: '$50.00',
          amount: '$50.00',
        },
        {
          description: 'Leaf and yard waste haul-off',
          quantity: '1 load',
          rate: '$35.00',
          amount: '$35.00',
        },
      ],
      total: '$425.00',
      notes:
        'November service, 4 mowing visits plus fall cleanup. Total due: $425.00 by the due date. Pay by Venmo or Zelle (details below). Next mowing visit Dec 1.',
      takeaways: [
        'Sample numbers for the format only. Use the visits and prices you agreed with your client.',
        'Writing the mowing dates on the line lets the client check the bill against their own calendar, which heads off "you only came three times" questions.',
        'Keeping the cleanup and haul-off on their own lines shows why this month costs more than a normal mowing month.',
      ],
    },
    depositTips: {
      heading: 'Deposit and prepayment tips for lawn care',
      paragraphs: [
        'Regular mowing is usually billed after the visits, per visit or monthly. Deposits make more sense on bigger one-time jobs such as a full fall cleanup, sod, or a mulch install where you buy materials first: asking for part up front covers the mulch or plants and holds the day on your schedule.',
        'Write the deposit amount, what it covers and when it is due on the estimate before you buy anything. If a client prepays a month or a season, put the dates it covers on the invoice so both of you know when the next bill is due.',
        'With PaidQuick Pro, an estimate can ask for a deposit the client approves from a link; once you confirm the deposit, it carries over to the invoice and the balance is already worked out.',
      ],
    },
    changeOrderTips: {
      heading: 'Extra work: added beds, more leaves, another haul',
      paragraphs: [
        'Lawn jobs grow on site: the client asks you to do the back beds too, the leaf pile is twice what you quoted, or there is a second trailer load to haul. Before you do the extra work, tell the client what it is and what it costs, and get a yes in writing, even a text.',
        'On the invoice, list it as its own line, for example "Approved extra (Nov 17): back bed cleanup", instead of raising the price of the original line.',
        'With PaidQuick Pro you can send a change order from the estimate; the client approves or declines it from a link, and approved changes carry into the invoice.',
      ],
    },
  },
  cleaning: {
    slug: 'cleaning',
    trade: 'Cleaning',
    eyebrow: 'PaidQuick / trade template',
    title: 'Cleaning Invoice Template: Free PDF, No Signup | PaidQuick',
    h1: 'Free Cleaning Invoice Template',
    lead: 'Bill a house, move-out or office clean with the address, date, rooms and add-ons on one invoice, add how the client pays you, and download the PDF free. No signup.',
    description:
      'Free cleaning invoice template: what to put on it, a worked $340 move-out deep clean example, deposit and extra-work tips, and a free invoice maker. No signup.',
    intro:
      'A cleaning invoice is clearest when it connects the amount due to a specific property, service date, and scope of work. Start with your business and client details, invoice number, issue date, service address, and the date or period covered. Then itemize standard cleaning, deep cleaning, move-in or move-out work, add-on rooms, supplies, and approved extras. A short description such as “kitchen deep clean” or “three-bedroom turnover clean” gives the client more useful context than a single line labeled “cleaning.”',
    details: [
      'For recurring residential or commercial clients, show each visit or billing period and note the service frequency. If the price changes because of square footage, number of rooms, occupancy, or condition, mention the agreed basis in the notes.',
      'Separate labor from pass-through supplies when that distinction matters. List special requests such as inside-oven cleaning, interior windows, linen changes, trash removal, or excess-condition work only when they were requested or agreed to.',
    ],
    lineItems: [
      {
        label: 'Move-out deep clean, 3 bed / 2 bath (empty home)',
        example: '1 service × $250.00 = $250.00',
      },
      { label: 'Inside oven', example: '1 add-on × $35.00 = $35.00' },
      { label: 'Inside fridge', example: '1 add-on × $35.00 = $35.00' },
      { label: 'Interior window sills and tracks', example: '1 add-on × $20.00 = $20.00' },
    ],
    terms:
      "Use the payment term you agreed to with the client—due on receipt for a one-time clean, or Net 7 or Net 15 for an ongoing account—and show the calendar due date. Include accepted payment methods and any late-payment language that already appears in your agreement. PaidQuick doesn't add any fees to this free invoice maker; a payment provider you choose may set its own terms or charges.",
    faq: [
      {
        question: 'What should a cleaning invoice describe?',
        answer:
          'Name the property or service address, service date, type of cleaning, and any add-ons or supplies that changed the total.',
      },
      {
        question: 'Should supplies be separate line items?',
        answer:
          'They can be. Separating agreed supply charges makes the invoice easier to review, especially for commercial or specialty cleaning work.',
      },
      {
        question: 'How do I invoice a recurring cleaning client?',
        answer:
          'Make one invoice per visit or per billing period and list the visit dates it covers, so the client can match it to their calendar. On the free invoice you make a new invoice each time; with PaidQuick Pro, recurring invoices can be set up on a weekly, monthly or custom schedule.',
      },
      {
        question: 'What if the home was dirtier than quoted?',
        answer:
          'Tell the client before you do the extra work and agree on the price, even by text. Then add it as its own line, for example "Approved extra: heavy grease, kitchen", instead of raising the main cleaning price after the fact.',
      },
      {
        question: 'Can I charge a fee if I could not get in?',
        answer:
          'Only if your agreement or booking terms say so. If they do, add it as its own line with the date and a short note, such as "Lockout fee per booking terms (Nov 12)".',
      },
      {
        question: 'Is the cleaning invoice template free?',
        answer:
          'Yes. The invoice maker is free, needs no signup, and downloads a PDF. Open it from this page and it starts with cleaning sample lines you can edit or delete. PaidQuick does not add fees; your payment app may have its own.',
      },
    ],
    whatToInclude: {
      heading: 'What to put on a cleaning invoice',
      items: [
        {
          label: 'Your business and the client',
          body: 'Business name, phone or email, the client name, and the address you cleaned. Property managers with several units need the unit number too.',
        },
        {
          label: 'Invoice number and dates',
          body: 'An invoice number, the issue date, the cleaning date or dates, and the due date written as a calendar date.',
        },
        {
          label: 'Type of clean and size',
          body: 'Standard, deep, move-in/move-out or post-construction, plus the size you priced it on, such as 3 bedrooms / 2 baths or square feet.',
        },
        {
          label: 'Add-ons on their own lines',
          body: 'Inside oven, inside fridge, interior windows, baseboards, laundry or garage. Add-ons on separate lines explain why the total is above the base price.',
        },
        {
          label: 'Supplies and extras',
          body: 'Special supplies the client asked for and approved extras (heavy condition, pet hair), each with a short note and the date it was agreed.',
        },
        {
          label: 'Payments and how to pay you',
          body: 'Any deposit already paid, the balance due, and the payment methods you accept (Venmo, Cash App, Zelle, PayPal).',
        },
      ],
    },
    workedExample: {
      heading: 'Worked example: a $340 move-out deep clean',
      intro:
        'Example job: a cleaning business does a move-out deep clean of an empty 3-bedroom, 2-bath house, with the oven and fridge cleaned inside. No deposit was taken.',
      lines: [
        {
          description: 'Move-out deep clean, 3 bed / 2 bath (empty home)',
          quantity: '1',
          rate: '$250.00',
          amount: '$250.00',
        },
        {
          description: 'Inside oven',
          quantity: '1',
          rate: '$35.00',
          amount: '$35.00',
        },
        {
          description: 'Inside fridge',
          quantity: '1',
          rate: '$35.00',
          amount: '$35.00',
        },
        {
          description: 'Interior window sills and tracks',
          quantity: '1',
          rate: '$20.00',
          amount: '$20.00',
        },
      ],
      total: '$340.00',
      notes:
        'Move-out deep clean completed Nov 14. Total due: $340.00 by the due date. Pay by Zelle or Cash App (details below).',
      takeaways: [
        'Sample numbers for the format only. Use the scope and prices you agreed with your client.',
        'Writing the home size on the main line shows what the base price covers, so add-ons do not look like surprise charges.',
        'For a landlord or property manager, add the unit address and move-out date so they can match it to the tenant file.',
      ],
    },
    depositTips: {
      heading: 'Deposit tips for cleaning jobs',
      paragraphs: [
        'Regular house cleaning is usually paid after each visit. A deposit makes more sense for big one-time jobs such as move-out, post-construction or first-time deep cleans, where you block several hours or bring a second cleaner: a booking deposit holds the slot and covers you if the client cancels late.',
        'Write the deposit amount, what it covers, and your cancellation or lockout terms when the client books, before the day of the clean.',
        'With PaidQuick Pro, an estimate can ask for a deposit the client approves from a link; once you confirm the deposit, it carries over to the invoice and the balance is already worked out.',
      ],
    },
    changeOrderTips: {
      heading: 'Extra work: heavier mess, added rooms, add-ons on the day',
      paragraphs: [
        'Cleaning jobs change at the door: the home is dirtier than the photos showed, the client adds the garage or the inside of the cabinets, or there is pet hair everywhere. Before you do the extra work, tell the client what it is and what it costs, and get a yes in writing, even a text.',
        'On the invoice, list it as its own line, for example "Approved extra (Nov 14): inside kitchen cabinets", instead of raising the price of the main cleaning line.',
        'With PaidQuick Pro you can send a change order from the estimate; the client approves or declines it from a link, and approved changes carry into the invoice.',
      ],
    },
  },
  painting: {
    slug: 'painting',
    trade: 'Painting',
    eyebrow: 'PaidQuick / trade template',
    title: 'Painting Invoice Template: Free PDF, No Signup | PaidQuick',
    h1: 'Free Painting Invoice Template',
    lead: 'Bill prep, rooms, doors and paint on separate lines, show the deposit already paid, and download a clean PDF free. No signup or account.',
    description:
      'Free painting invoice template: what to put on it, a worked $1,850 interior repaint with a $600 deposit, deposit and change-order tips, and a free invoice maker. No signup.',
    intro:
      'A painting invoice should help the client connect the final amount to the agreed scope. Include your business name and contact details, the client and project address, invoice number, issue date, due date, and the project or estimate reference if you use one. Describe the surfaces or rooms completed, the finish or coats included, preparation work, materials, and any approved change orders. If the work was billed by milestone, identify the milestone so the invoice is not mistaken for a deposit, progress payment, or final balance.',
    details: [
      'Itemize preparation such as patching, sanding, caulking, priming, masking, or furniture protection when it is part of the agreed scope. List paint and other materials separately when the client needs a record of what was supplied or when the estimate treats materials as a pass-through.',
      'For a multi-room or exterior project, use one line per room, elevation, or work phase. Include quantities such as rooms, square feet, doors, or hours only when they make the calculation easier to understand.',
    ],
    lineItems: [
      { label: 'Living room prep and paint', example: '1 room × $720.00 = $720.00' },
      { label: 'Interior doors', example: '5 doors × $85.00 = $425.00' },
      { label: 'Exterior trim preparation', example: '1 phase × $480.00 = $480.00' },
      { label: 'Primer and paint materials', example: '1 allowance × $260.00 = $260.00' },
    ],
    terms:
      "Match the invoice to the project agreement: a deposit, milestone, or final balance should be labeled plainly. Add the due date, payment methods, and a short note about the work phase covered. If changes were approved, reference the change order rather than hiding it in the total. PaidQuick doesn't add any fees to this free invoice maker; your selected payment provider may apply its own terms or charges.",
    faq: [
      {
        question: 'Should painting invoices list preparation work?',
        answer:
          'Yes. Listing preparation separately shows what was included and helps the client understand the labor behind the finished surface.',
      },
      {
        question: 'How do I invoice a painting project in stages?',
        answer:
          'Label each invoice as a deposit, progress milestone, or final balance and identify the rooms, surfaces, or phase it covers.',
      },
      {
        question: 'Should paint and materials be on a separate line?',
        answer:
          'Yes. A separate materials line shows the client what the paint, primer, caulk and tape cost apart from your labor, and says whether the amount is an allowance or what you actually spent.',
      },
      {
        question: 'How do I show a deposit on a free painting invoice?',
        answer:
          'The free invoice has no deposit field and lines cannot be negative. Bill one line at the balance, for example "Interior repaint, balance after $600 deposit", list the rooms in the notes, and write the job total, the deposit with its date and method, and the balance due. Deposit requests and payment tracking that work out the balance for you are part of PaidQuick Pro.',
      },
      {
        question: 'What if the client changes a color or adds a room?',
        answer:
          'Agree on the change and its price before you do the work, ideally in writing, then add it as its own line marked as an approved change with the date. With PaidQuick Pro you can send a change order from the estimate that the client approves from a link.',
      },
      {
        question: 'Is the painting invoice template free?',
        answer:
          'Yes. The invoice maker is free, needs no signup, and downloads a PDF. Open it from this page and it starts with painting sample lines you can edit or delete. PaidQuick does not add fees; your payment app may have its own.',
      },
    ],
    whatToInclude: {
      heading: 'What to put on a painting invoice',
      items: [
        {
          label: 'Your business and the client',
          body: 'Business name, phone or email, the client name, and the address of the house or building you painted.',
        },
        {
          label: 'Invoice number, dates and estimate',
          body: 'An invoice number, the issue date, the due date written as a calendar date, and the estimate it follows if you sent one.',
        },
        {
          label: 'One line per room or surface',
          body: 'Name the room, wall, door set or exterior side and what was included, such as walls and trim, two coats. "Painting" alone is hard to check.',
        },
        {
          label: 'Prep work',
          body: 'Patching, sanding, caulking, priming and masking take real time. Show them in the description or on their own line when they were part of the price.',
        },
        {
          label: 'Paint and materials',
          body: 'Put paint, primer and supplies on their own line and say whether it is an allowance or the actual cost. Color names and sheen help the client later.',
        },
        {
          label: 'Changes, deposit and balance',
          body: 'Approved changes on their own dated lines, the deposit already paid, the balance due, and the payment methods you accept (Venmo, Cash App, Zelle, PayPal).',
        },
      ],
    },
    workedExample: {
      heading: 'Worked example: a $1,850 interior repaint',
      intro:
        'Example job: Rivera Painting Co. repaints a living room, a hallway and five interior doors for Maria Lopez. She paid a $600 deposit when she approved the estimate. This is the final invoice.',
      lines: [
        {
          description: 'Living room: patch, sand, spot-prime, two coats on walls',
          quantity: '1 room',
          rate: '$720.00',
          amount: '$720.00',
        },
        {
          description: 'Hallway: walls and baseboards, prep and two coats',
          quantity: '1 area',
          rate: '$445.00',
          amount: '$445.00',
        },
        {
          description: 'Interior doors: both sides, two coats',
          quantity: '5 doors',
          rate: '$85.00',
          amount: '$425.00',
        },
        {
          description: 'Primer and paint materials (allowance)',
          quantity: '1',
          rate: '$260.00',
          amount: '$260.00',
        },
      ],
      total: '$1,850.00',
      notes:
        'Job total: $1,850.00. Deposit received with estimate approval: $600.00. Balance due: $1,250.00 by the due date. Colors and sheen as approved on the estimate. Pay by Zelle or Venmo (details below).',
      takeaways: [
        'Sample numbers for the format only. Use the scope and price you agreed with your client.',
        'On a free invoice, bill one line at the balance (for example "Interior repaint: living room, hallway, 5 doors, balance after $600 deposit", $1,250) and keep the room list and the full math in the notes, because free lines cannot be negative.',
        'Label the invoice as the final invoice so the client does not mistake it for another deposit or a progress bill.',
      ],
    },
    depositTips: {
      heading: 'Deposit tips for painting jobs',
      paragraphs: [
        'Painters often buy paint and block days on the schedule before the first coat goes on. Asking for a deposit when the client approves the estimate covers those materials and holds the dates, so you are not paying for their paint out of your own pocket.',
        'Write the deposit amount, what it covers and when it is due on the estimate before you buy anything. For longer interior or exterior projects, bill in labeled stages (deposit, progress by room or side of the house, final balance) instead of one large invoice at the end. Some states limit how much a home improvement contractor can collect up front, so check your state rules.',
        'With PaidQuick Pro, an estimate can ask for a deposit the client approves from a link; once you confirm the deposit, it carries over to the invoice and the balance is already worked out.',
      ],
    },
    changeOrderTips: {
      heading: 'Change orders: new colors, extra rooms, surprise repairs',
      paragraphs: [
        'Painting scopes change on site: the client picks a different color after the first coat, adds an accent wall or a bedroom, or the drywall under old wallpaper needs more repair than anyone expected. Before you do the extra work, tell the client what it is and what it costs, and get a yes in writing, even a text.',
        'On the invoice, list it as its own line, for example "Approved change (Nov 10): bedroom accent wall, two coats", instead of raising the price of the original room line.',
        'With PaidQuick Pro you can send a change order from the estimate; the client approves or declines it from a link, and approved changes carry into the invoice.',
      ],
    },
  },
  'pressure-washing': {
    slug: 'pressure-washing',
    trade: 'Pressure washing',
    eyebrow: 'PaidQuick / trade template',
    title: 'Free Pressure Washing Invoice Template | PaidQuick',
    description:
      'Make a pressure washing invoice with service areas, sample line items, payment terms, and a free PaidQuick invoice maker.',
    intro:
      'A pressure washing invoice should name the property, service date, and areas cleaned so the client can confirm what was completed. Add your business details, the client’s details, invoice number, issue date, due date, subtotal, applicable tax, and total. Use separate lines for driveways, sidewalks, patios, decks, fences, building exteriors, or other surfaces. If the price reflects square footage, linear feet, a minimum service charge, or an access constraint, state that basis in the description or notes.',
    details: [
      'Record the service areas and any agreed preparation, such as moving light furniture or rinsing a specific section. If a treatment, detergent, stain treatment, or sealing step was included, show it separately so the invoice reflects more than just “pressure washing.”',
      'For commercial work, include the site contact or purchase-order reference when one exists. For residential work, a service address and a short description of the cleaned surfaces are usually enough to connect the invoice to the job.',
    ],
    lineItems: [
      { label: 'Driveway cleaning', example: '1 service × $180.00 = $180.00' },
      { label: 'Patio and walkway cleaning', example: '1 service × $145.00 = $145.00' },
      { label: 'House siding wash', example: '1 service × $310.00 = $310.00' },
      { label: 'Algae treatment', example: '1 treatment × $65.00 = $65.00' },
    ],
    terms:
      "For a one-time job, due on receipt or a short agreed term can keep the invoice straightforward. For property managers or commercial clients, use the Net term in your agreement and include the actual due date. Show accepted payment methods and any job reference the client should use. PaidQuick doesn't add any fees to this free invoice maker; your chosen payment provider may have its own terms or charges.",
    faq: [
      {
        question: 'What surfaces should a pressure washing invoice list?',
        answer:
          'List each cleaned area—such as a driveway, patio, siding, deck, or fence—so the client can compare the invoice with the completed work.',
      },
      {
        question: 'Can I include treatments on the same invoice?',
        answer:
          'Yes. Show detergent, stain, algae, or sealing treatments as separate agreed line items with a plain-language description.',
      },
    ],
  },
  handyman: {
    slug: 'handyman',
    trade: 'Handyman',
    eyebrow: 'PaidQuick / trade template',
    title: 'Free Handyman Invoice Template | PaidQuick',
    description:
      'Free handyman invoice template: what to put on it, a worked $680 vanity-swap example, deposit and change-order tips, and a free invoice maker. No sign-up.',
    intro:
      'A handyman invoice is easier to review when each repair is tied to a room, fixture, or work order. Record the visit date and property address, then separate labor, parts, and approved follow-up work. A short note about the completed repair helps a homeowner or property manager compare the invoice with the original request.',
    details: [
      'For a punch list, give each task its own line instead of combining unrelated repairs. Describe the item repaired, the number of units or hours, and any materials supplied. Keep work outside your license or agreed scope off the invoice.',
      'If a client approves additional work during a visit, identify it as an approved extra and note when it was authorized. Add the invoice number, issue date, due date, subtotal, tax when applicable, and total.',
    ],
    lineItems: [
      { label: 'Small repair visit', example: 'Example range: 1 visit × $125–$250' },
      { label: 'Drywall patch and touch-up', example: 'Example range: 1 area × $150–$350' },
      { label: 'Door or cabinet hardware adjustment', example: 'Example range: 1 task × $75–$180' },
      { label: 'Parts and fasteners', example: 'Example range: 1 materials allowance × $15–$60' },
    ],
    terms:
      'For a one-time repair, state whether the balance is due at the end of the visit or by a date you agreed to. If you bill Net 7, show the calendar due date. List the payment instructions for your own Venmo, Cash App, PayPal, or Zelle account only when you accept that method, and separate parts from labor when it helps explain the total.',
    faq: [
      {
        question: 'Should a handyman invoice list each repair separately?',
        answer:
          'Yes. A separate line for each approved repair makes a punch-list visit easier to compare with the work request.',
      },
      {
        question: 'How should I list parts?',
        answer:
          'Describe the supplied part or use a materials line, and note whether the amount is an allowance or the actual agreed charge.',
      },
      {
        question: 'Should labor and materials be on separate lines?',
        answer:
          'Yes. Separate lines let the client see what the parts cost and what your time cost, and they make it easier to explain a materials deposit or a price change later.',
      },
      {
        question: 'How do I show a deposit on a free handyman invoice?',
        answer:
          'The free invoice has no deposit field and lines cannot be negative. Put the balance on the line, for example "Vanity swap, balance after $300 deposit", and write the job total, the deposit with its date and method, and the balance due in the notes. Deposit requests and payment tracking that update the balance for you are part of PaidQuick Pro.',
      },
      {
        question: 'What if the client adds work during the job?',
        answer:
          'Get the client to agree to the extra work and its price before you do it, then add it as its own line marked as an approved extra with the date. With PaidQuick Pro you can send a change order from the estimate that the client approves from a link.',
      },
      {
        question: 'Is the handyman invoice template free?',
        answer:
          'Yes. The invoice maker is free, needs no sign-up, and downloads a PDF. Open it from this page and it starts with handyman sample lines you can edit or delete. PaidQuick does not add fees; your payment app may have its own.',
      },
    ],
    whatToInclude: {
      heading: 'What to put on a handyman invoice',
      items: [
        {
          label: 'Your business and the client',
          body: 'Business name, phone or email, the client name, and the address where you did the work.',
        },
        {
          label: 'Invoice number and dates',
          body: 'An invoice number, the date of the visit, the issue date, and the due date written as a calendar date.',
        },
        {
          label: 'One line per task',
          body: 'Name the room or fixture: "Hall bath: replace vanity" says more than "repairs". Unrelated punch-list items each get their own line.',
        },
        {
          label: 'Labor and materials apart',
          body: 'Show parts on their own line, and say whether the amount is an allowance or what you actually paid.',
        },
        {
          label: 'Approved extras',
          body: 'Work the client added on site goes on a separate line marked as an approved extra, with the date they agreed.',
        },
        {
          label: 'Payments and how to pay',
          body: 'Any deposit already paid, the balance due, and only the payment methods you accept (Venmo, Cash App, Zelle, PayPal).',
        },
      ],
    },
    workedExample: {
      heading: 'Worked example: a $680 vanity swap',
      intro:
        'Example job: a homeowner wants an old bathroom vanity replaced with a new one they picked out. Labor and materials go on separate lines.',
      lines: [
        {
          description:
            'Labor: remove old vanity, install new vanity and faucet, reconnect and test',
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
      ],
      total: '$680.00',
      notes:
        'Job total: $680.00. Deposit received for materials: $300.00. Balance due: $380.00 by the due date. Pay by Zelle or Venmo (details below).',
      takeaways: [
        'Sample numbers for the format only. Use the scope and price you agreed with your client.',
        'On a free invoice, put the balance on the line (for example "Vanity swap, balance after $300 deposit", $380) and keep the full math in the notes, because free lines cannot be negative.',
        'Check your state and local rules on which repairs a handyman may do; keep licensed work off the invoice if it was not yours to do.',
      ],
    },
    depositTips: {
      heading: 'Deposit tips for handyman jobs',
      paragraphs: [
        'Small repairs are usually paid at the end of the visit. A deposit makes more sense when you have to buy parts first, like a vanity, a door, or a ceiling fan the client chose. Asking for the materials cost up front means you are not paying for their parts out of your own pocket.',
        'Say the deposit amount, what it covers, and when it is due before you buy anything, and write it on the estimate. When the job is done, the final invoice shows the job total, the deposit already paid, and the balance.',
        'With PaidQuick Pro, an estimate can ask for a deposit the client approves from a link; once you confirm the deposit, it carries over to the invoice and the balance is already worked out.',
      ],
    },
    changeOrderTips: {
      heading: 'Change orders: when the job grows',
      paragraphs: [
        'Handyman jobs grow on site: the wall behind the old vanity needs patching, or the client asks you to hang a mirror while you are there. Before you do the extra work, tell the client what it is and what it costs, and get a yes in writing, even a text.',
        'On the invoice, list it as its own line, for example "Approved extra (Nov 12): patch and paint wall behind vanity", instead of raising the price of the original line.',
        'With PaidQuick Pro you can send a change order from the estimate; the client approves or declines it from a link, and approved changes carry into the invoice.',
      ],
    },
    relatedTrades: ['plumbing', 'painting'],
    priceContext:
      'Illustrative Florida examples only. Local labor, access, repair scope, materials, and licensing requirements change the final quote; replace these ranges with your own agreed prices.',
  },
  landscaping: {
    slug: 'landscaping',
    trade: 'Landscaping',
    eyebrow: 'PaidQuick / trade template',
    title: 'Landscaping Invoice Template: Free PDF, No Signup | PaidQuick',
    h1: 'Free Landscaping Invoice Template',
    lead: 'Bill labor, plants, mulch, edging and haul-off on separate lines, show the deposit you already received, and download a clean PDF free. No signup or account.',
    description:
      'Free landscaping invoice template: what to put on it, a worked $1,500 front-bed refresh with a $500 deposit, deposit and change-order tips, and a free invoice maker. No signup.',
    intro:
      'A landscaping invoice should show which outdoor areas were serviced and whether the work was recurring maintenance or a one-time project. Include the property address, service date, and billing period, then separate routine care from planting, mulch, edging, or cleanup. That makes each visit and any approved add-on easier to identify.',
    details: [
      'For a project, describe the bed, planting area, or other location and list quantities for plants, mulch, soil, and disposal separately when useful. For a route account, show the dates or number of visits included in the invoice.',
      'Note weather-related rescheduling or customer-approved changes in the work description. Include your business and client details, invoice number, due date, subtotal, applicable tax, and total.',
    ],
    lineItems: [
      { label: 'Bed cleanup and old plant removal (labor)', example: '1 job × $420.00 = $420.00' },
      { label: 'Shrubs, 3-gallon, planted', example: '12 plants × $30.00 = $360.00' },
      { label: 'Mulch, delivered and spread', example: '6 cubic yards × $55.00 = $330.00' },
      { label: 'Bed edging installed', example: '60 feet × $5.00 = $300.00' },
      { label: 'Debris haul-off', example: '1 load × $90.00 = $90.00' },
    ],
    terms:
      'For routine maintenance, identify the service dates and whether payment is due after each visit or by the end of the billing period. For a one-time landscape project, use the deposit, milestones and due dates in your written agreement, and label the invoice as the deposit, a progress bill, or the final balance. Show your own Venmo, Cash App, PayPal, or Zelle payment instructions only if you accept that method. PaidQuick does not add any fees to this free invoice maker; your payment provider may have its own.',
    faq: [
      {
        question: 'What should a landscaping invoice include?',
        answer:
          'Include the property, dates or billing period, work areas, service frequency, approved extras, and any materials billed separately.',
      },
      {
        question: 'How do I invoice a recurring maintenance route?',
        answer:
          'List the covered visit dates or count, the agreed service frequency, and any additional work approved during the period. On the free invoice you make a new invoice each period; with PaidQuick Pro, recurring invoices can go out weekly, monthly or on your own schedule.',
      },
      {
        question: 'Should I list plants and mulch separately from labor?',
        answer:
          'Usually, yes. Materials on their own lines with a quantity (12 shrubs, 6 cubic yards of mulch) show the client what they paid for and make it easy to compare the invoice to the estimate. If your agreement is one flat project price, one line is fine; put the scope in the description.',
      },
      {
        question: 'How do I show a deposit the client already paid?',
        answer:
          'Free invoice lines cannot be negative, so bill the remaining balance as one line (for example "Front bed refresh, balance after $500 deposit") and write the full math in the notes: job total, deposit received, balance due. With PaidQuick Pro, a deposit you confirm on the estimate carries to the invoice and the balance is worked out for you.',
      },
      {
        question: 'What if plants die after the job is finished?',
        answer:
          'Follow whatever plant warranty or care terms are in your written agreement. If you replace plants under that agreement, you can note it on the next invoice at no charge; if the client asks for extra plants, agree on the price first and add them as a new dated line.',
      },
      {
        question: 'Is the landscaping invoice template free?',
        answer:
          'Yes. The invoice maker is free, needs no signup, and downloads a PDF. Open it from this page and it starts with landscaping sample lines you can edit or delete. PaidQuick does not add fees; your payment app may have its own.',
      },
    ],
    whatToInclude: {
      heading: 'What to put on a landscaping invoice',
      items: [
        {
          label: 'Your business and the client',
          body: 'Business name, phone or email, the client name, and the property address where you did the work.',
        },
        {
          label: 'Invoice number, dates and type',
          body: 'An invoice number, the issue date, the due date as a calendar date, and whether this is the deposit, a progress bill, the final invoice, or a maintenance month.',
        },
        {
          label: 'The work area',
          body: 'Which beds, yard areas or sides of the house the work covered, such as "front beds along the driveway", so the client can match the bill to what they see.',
        },
        {
          label: 'Labor on its own line',
          body: 'Cleanup, removal, planting and installation labor, as one job price or by hours if that is how you quoted it.',
        },
        {
          label: 'Materials with quantities',
          body: 'Plants (count and pot size), mulch or soil (cubic yards), edging (feet), sod (pallets or square feet), each on its own line.',
        },
        {
          label: 'Haul-off, extras, payments and how to pay you',
          body: 'Debris or dump fees, approved extras on dated lines, any deposit already paid, the balance due, and the payment methods you accept (Venmo, Cash App, Zelle, PayPal).',
        },
      ],
    },
    workedExample: {
      heading: 'Worked example: a $1,500 front-bed refresh with a $500 deposit',
      intro:
        'Example job: a landscaper clears the old shrubs and weeds from a homeowner’s front beds, plants 12 new shrubs, spreads fresh mulch and installs new edging. The client paid a $500 deposit when they approved the estimate, to cover plants and mulch. This is the final invoice.',
      lines: [
        {
          description: 'Front beds: remove old shrubs and weeds, prep soil (labor)',
          quantity: '1 job',
          rate: '$420.00',
          amount: '$420.00',
        },
        {
          description: 'Shrubs, 3-gallon, planted',
          quantity: '12 plants',
          rate: '$30.00',
          amount: '$360.00',
        },
        {
          description: 'Mulch, delivered and spread',
          quantity: '6 cubic yards',
          rate: '$55.00',
          amount: '$330.00',
        },
        {
          description: 'Bed edging installed along driveway and walk',
          quantity: '60 feet',
          rate: '$5.00',
          amount: '$300.00',
        },
        {
          description: 'Old shrubs and debris haul-off',
          quantity: '1 load',
          rate: '$90.00',
          amount: '$90.00',
        },
      ],
      total: '$1,500.00',
      notes:
        'Job total: $1,500.00. Deposit received with estimate approval: $500.00. Balance due: $1,000.00 by the due date. Water new shrubs daily for the first two weeks. Pay by Zelle or Venmo (details below).',
      takeaways: [
        'Sample numbers for the format only. Use the scope and prices you agreed with your client.',
        'On a free invoice, bill one line at the balance (for example "Front bed refresh: 12 shrubs, 6 yd mulch, 60 ft edging, balance after $500 deposit", $1,000) and keep the itemized list and the full math in the notes, because free lines cannot be negative.',
        'Plant count, mulch yards and edging feet on their own lines let the client check the job against the estimate without calling you.',
      ],
    },
    depositTips: {
      heading: 'Deposit tips for landscaping jobs',
      paragraphs: [
        'Landscaping projects often mean buying plants, mulch, stone or sod before you start. Asking for a deposit when the client approves the estimate covers those materials and holds the date on your schedule. Many landscapers set it to roughly the material cost; use whatever your agreement says.',
        'Write the deposit amount, what it covers and when it is due on the estimate, and say whether it is refundable if the client cancels after you have bought materials. On the final invoice, show the job total, the deposit received and the balance due.',
        'Regular maintenance is usually billed after the visits, per visit or monthly, without a deposit. If a client prepays a season, put the dates it covers on each invoice.',
        'With PaidQuick Pro, an estimate can ask for a deposit the client approves from a link; once you confirm you received it, it carries over to the invoice and the balance is already worked out.',
      ],
    },
    changeOrderTips: {
      heading: 'Change orders: more plants, another bed, a second load',
      paragraphs: [
        'Landscaping scope changes on site: the client wants the side bed done too, picks a bigger plant, or the old roots fill a second trailer. Before you do the extra work, tell the client what it is and what it costs, and get a yes in writing, even a text.',
        'On the invoice, list it as its own line, for example "Approved change (Nov 18): side bed, 4 shrubs and 2 yd mulch", instead of raising the price of the original lines.',
        'With PaidQuick Pro you can send a change order from the estimate; the client approves or declines it from a link, and approved changes carry into the invoice.',
      ],
    },
    relatedTrades: ['lawn-care', 'pool-cleaning'],
    priceContext:
      'Illustrative sample prices only. Yard size, access, season, plant sizes, materials and city change a quote; use your own agreed prices on a real invoice.',
  },
  roofing: {
    slug: 'roofing',
    trade: 'Roofing',
    eyebrow: 'PaidQuick / trade template',
    title: 'Free Roofing Invoice Template | PaidQuick',
    description:
      'Build a roofing invoice with property and work-area details, Florida sample price ranges, payment terms, and the free PaidQuick invoice maker.',
    intro:
      'A roofing invoice should identify the property, roof area, and repair or installation phase it covers. Reference the signed estimate or change order, describe the materials and labor supplied, and distinguish an inspection, a repair, and a progress invoice. Clear line items help the customer connect the bill to the documented scope.',
    details: [
      'For repair work, describe the affected area and the specific repair completed without implying that an inspection guarantees future performance. For a larger project, label each invoice as the agreed deposit, progress milestone, or final balance.',
      'List material quantities and disposal separately when they are part of the agreed scope. Include the job address, invoice number, issue date, due date, subtotal, applicable tax, and total.',
    ],
    lineItems: [
      { label: 'Roof inspection visit', example: 'Example range: 1 visit × $125–$300' },
      { label: 'Small shingle repair', example: 'Example range: 1 repair area × $250–$800' },
      { label: 'Flashing repair', example: 'Example range: 1 area × $300–$900' },
      { label: 'Haul-away and disposal', example: 'Example range: 1 load × $75–$250' },
    ],
    terms:
      'Use the deposit, milestone, and final-payment schedule in the signed roofing agreement, and identify the phase covered by this invoice. Put the agreed due date and your own Venmo, Cash App, PayPal, or Zelle instructions on the invoice only when you accept that method. Do not use a sample amount as a project quote.',
    faq: [
      {
        question: 'Should a roofing invoice reference the estimate?',
        answer:
          'Yes. Include the estimate, work-order, or change-order reference so the billed phase can be matched to the approved scope.',
      },
      {
        question: 'How do I describe a progress invoice?',
        answer:
          'Name the milestone, work area, and materials covered, then show the balance and next due date stated in your agreement.',
      },
    ],
    relatedTrades: ['hvac', 'handyman'],
    priceContext:
      'Illustrative Florida examples only. Roof type, access, storm damage, materials, permits, and work scope can materially change a quote; replace these ranges with your agreed prices.',
  },
  hvac: {
    slug: 'hvac',
    trade: 'HVAC',
    eyebrow: 'PaidQuick / trade template',
    title: 'Free HVAC Invoice Template | PaidQuick',
    description:
      'Create an HVAC service invoice with equipment and work details, Florida sample price ranges, payment terms, and a free PaidQuick invoice maker.',
    intro:
      'An HVAC invoice is clearer when it identifies the system serviced and the reason for the visit. Include the service address, equipment or system reference, visit date, and work performed. Separate a diagnostic visit from approved repair labor, replacement parts, and any maintenance service so the customer can follow the charge.',
    details: [
      'For recurring maintenance, name the visit and the covered system. For a repair, describe the reported issue, work completed, and parts installed without promising a future outcome. Add a work-order number if a property manager or customer supplied one.',
      'Show the invoice number, issue and due dates, labor, parts, subtotal, applicable tax, and total. If a repair was declined, do not include it as completed work.',
    ],
    lineItems: [
      { label: 'Single-system AC tune-up', example: 'Example range: 1 visit × $100–$250' },
      { label: 'Condensate drain-line service', example: 'Example range: 1 service × $125–$300' },
      { label: 'Thermostat replacement labor', example: 'Example range: 1 task × $90–$325' },
      { label: 'Replacement filter', example: 'Example range: 1 filter × $15–$65' },
    ],
    terms:
      'For a completed service call, state whether the balance is due on completion or on a later date agreed with the customer. List the diagnostic, approved repair, and parts separately. Include your own Venmo, Cash App, PayPal, or Zelle payment instructions only when you accept that method, and use the due date in your service agreement.',
    faq: [
      {
        question: 'What equipment detail belongs on an HVAC invoice?',
        answer:
          'Identify the system or equipment serviced and include the visit date, service type, and any approved parts or repair work.',
      },
      {
        question: 'Should diagnostics and repairs be separate lines?',
        answer:
          'Separate lines help distinguish the service visit from additional repair work and parts approved by the customer.',
      },
    ],
    relatedTrades: ['plumbing', 'roofing'],
    priceContext:
      'Illustrative Florida examples only. System size, equipment condition, parts, access, and service area affect actual pricing; use your own agreed prices.',
  },
  plumbing: {
    slug: 'plumbing',
    trade: 'Plumbing',
    eyebrow: 'PaidQuick / trade template',
    title: 'Free Plumbing Invoice Template | PaidQuick',
    description:
      'Send a plumbing invoice with fixture and repair details, Florida sample price ranges, payment terms, and the free PaidQuick invoice maker.',
    intro:
      'A plumbing invoice should tell the customer which fixture or line was serviced and what work was completed. Note the visit date and address, then separate diagnosis, labor, replacement parts, and any approved follow-up. If the work covered more than one issue, use a separate line for each so the total is easy to review.',
    details: [
      'For a replacement, identify the fixture or part and whether the client supplied it. Describe access or additional work only when it was part of the approved scope. A plain-language note is more useful than an unexplained service code.',
      'Include the work-order reference if one exists, your invoice number, due date, subtotal, applicable tax, and total. Keep any warranty or future-service language consistent with your actual agreement.',
    ],
    lineItems: [
      { label: 'Service call and diagnostic', example: 'Example range: 1 visit × $75–$175' },
      { label: 'Basic drain clearing', example: 'Example range: 1 drain × $125–$450' },
      {
        label: 'Faucet or fixture replacement labor',
        example: 'Example range: 1 fixture × $150–$450',
      },
      { label: 'Common replacement parts', example: 'Example range: 1 parts line × $20–$150' },
    ],
    terms:
      'State whether payment is due when the repair is complete or by a later date agreed with the customer. For multi-visit work, identify the service phase and the balance carried forward. Show your own Venmo, Cash App, PayPal, or Zelle instructions only when accepted, and keep the due date consistent with your written terms.',
    faq: [
      {
        question: 'How can a plumbing invoice explain a repair?',
        answer:
          'Name the fixture, drain, or line, then list diagnosis, approved labor, and parts so the customer can connect the charge to the work.',
      },
      {
        question: 'Should customer-supplied fixtures appear on the invoice?',
        answer:
          'Yes. Note that the customer supplied the fixture and list any installation labor or other agreed work separately.',
      },
    ],
    relatedTrades: ['hvac', 'handyman'],
    priceContext:
      'Illustrative Florida examples only. The issue, access, parts, emergency timing, and local service area can change actual prices; replace ranges with your agreed prices.',
  },
  'junk-removal': {
    slug: 'junk-removal',
    trade: 'Junk removal',
    eyebrow: 'PaidQuick / trade template',
    title: 'Free Junk Removal Invoice Template | PaidQuick',
    description:
      'Prepare a junk removal invoice with load and disposal details, Florida sample price ranges, clear terms, and a free PaidQuick invoice maker.',
    intro:
      'A junk removal invoice should describe what was collected and how the job was priced. Record the pickup address and date, then identify the approximate load size, bulky items, labor, and any agreed disposal or sorting charges. This helps a customer connect the total with the items removed.',
    details: [
      'When the final load size changes from the estimate, describe the revised scope and reference the customer approval. Keep restricted or special handling separate from ordinary hauling when it applies to the agreement.',
      'Include the job reference, invoice number, issue date, due date, subtotal, applicable tax, and total. Avoid listing items that were not accepted for removal or services that were not completed.',
    ],
    lineItems: [
      { label: 'Small pickup or minimum load', example: 'Example range: 1 pickup × $125–$250' },
      { label: 'Quarter-truck load', example: 'Example range: 1 load × $175–$350' },
      { label: 'Half-truck load', example: 'Example range: 1 load × $350–$650' },
      { label: 'Bulky-item handling', example: 'Example range: 1 item × $35–$125' },
    ],
    terms:
      'For a one-time pickup, state whether payment is due after loading or by a later date agreed in writing. If load size or item count changes, record the approved change before billing it. Show your own Venmo, Cash App, PayPal, or Zelle instructions only if you accept that method.',
    faq: [
      {
        question: 'What should a junk removal invoice describe?',
        answer:
          'Name the pickup location, date, approximate load or accepted items, and any agreed handling or disposal line.',
      },
      {
        question: 'How do I invoice when the load size changes?',
        answer:
          'Describe the updated load size and reference the customer-approved price or scope change on a separate line.',
      },
    ],
    relatedTrades: ['cleaning', 'landscaping'],
    priceContext:
      'Illustrative Florida examples only. Volume, access, weight, item type, and disposal requirements affect the actual price; replace these amounts with your agreed quote.',
  },
  'pool-cleaning': {
    slug: 'pool-cleaning',
    trade: 'Pool cleaning',
    eyebrow: 'PaidQuick / trade template',
    title: 'Free Pool Cleaning Invoice Template | PaidQuick',
    description:
      'Create a pool cleaning invoice with visit and service details, Florida sample price ranges, payment terms, and a free PaidQuick invoice maker.',
    intro:
      'A pool cleaning invoice should make the service period and visit frequency clear. Identify the property and covered dates, then list routine cleaning separately from filter service, chemical supplies, or a customer-approved repair. For a route account, show the number of visits in the billing period.',
    details: [
      'State what routine service included, such as skimming, brushing, vacuuming, basket cleaning, or a water test, only when those tasks were part of your service agreement. List chemicals or equipment work separately when billed as an extra.',
      'Include the invoice number, due date, property reference, service period, subtotal, applicable tax, and total. Note any skipped or rescheduled visits so the invoice matches the service record.',
    ],
    lineItems: [
      { label: 'Weekly maintenance visit', example: 'Example range: 1 visit × $30–$65' },
      { label: 'Four-visit monthly service', example: 'Example range: 4 visits × $120–$260' },
      { label: 'Filter cleaning', example: 'Example range: 1 service × $125–$275' },
      {
        label: 'Additional chemical supplies',
        example: 'Example range: 1 agreed allowance × $20–$75',
      },
    ],
    terms:
      'For route service, show the dates or visit count and use the billing cycle and due date agreed with the customer. Identify extra chemicals or filter work separately from routine service. Include your own Venmo, Cash App, PayPal, or Zelle instructions only when you accept that method.',
    faq: [
      {
        question: 'Should a pool service invoice list every visit?',
        answer:
          'List the covered service dates or visit count and the billing period so a customer can compare the invoice with the route record.',
      },
      {
        question: 'How should I bill extra chemical or filter work?',
        answer:
          'Show agreed chemicals and filter service as separate lines rather than blending them into the recurring visit charge.',
      },
    ],
    relatedTrades: ['landscaping', 'handyman'],
    priceContext:
      'Illustrative Florida examples only. Pool size, access, service frequency, chemicals, and filter type affect actual pricing; use your own agreed rates.',
  },
  'mobile-detailing': {
    slug: 'mobile-detailing',
    trade: 'Mobile detailing',
    eyebrow: 'PaidQuick / trade template',
    title: 'Free Mobile Detailing Invoice Template | PaidQuick',
    description:
      'Send a mobile detailing invoice with vehicle and service details, Florida sample price ranges, payment terms, and a free PaidQuick invoice maker.',
    intro:
      'A mobile detailing invoice should identify the vehicle and the package or services completed. Record the service date and location, then separate an interior detail, exterior wash, stain treatment, or other approved add-on. If vehicle size or condition changes the agreed package, note the change before listing the final total.',
    details: [
      'Include the vehicle year, make, model, or another customer-approved identifier without adding unnecessary personal data. Describe the interior or exterior work completed and list optional services only when they were selected.',
      'Add the invoice number, issue date, due date, subtotal, applicable tax, and total. A service note such as “sedan interior detail” gives the customer more context than a single line called “detail.”',
    ],
    lineItems: [
      { label: 'Sedan exterior detail', example: 'Example range: 1 vehicle × $100–$250' },
      { label: 'Sedan interior detail', example: 'Example range: 1 vehicle × $125–$275' },
      { label: 'SUV or larger vehicle adjustment', example: 'Example range: 1 vehicle × $35–$100' },
      { label: 'Seat or carpet extraction', example: 'Example range: 1 add-on × $50–$150' },
    ],
    terms:
      'For a single appointment, state whether the balance is due after the customer reviews the vehicle or by another agreed date. Show the selected package and any approved add-ons separately. Include your own Venmo, Cash App, PayPal, or Zelle instructions only when you accept that method.',
    faq: [
      {
        question: 'What vehicle details should appear on an invoice?',
        answer:
          'Use a practical vehicle identifier such as year, make, model, or a customer-approved description, plus the service date and selected work.',
      },
      {
        question: 'How should I list detailing add-ons?',
        answer:
          'Put each selected service, such as seat extraction or a vehicle-size adjustment, on its own line with the agreed amount.',
      },
    ],
    relatedTrades: ['cleaning', 'junk-removal'],
    priceContext:
      'Illustrative Florida examples only. Vehicle size, condition, travel, and service selection affect actual pricing; replace these sample ranges with your own agreed prices.',
  },
  electrician: {
    slug: 'electrician',
    trade: 'Electrician',
    eyebrow: 'PaidQuick / trade template',
    title: 'Free Electrician Invoice Template | PaidQuick',
    description:
      'Create an electrical service invoice with work details, Florida sample price ranges, payment terms, and the free PaidQuick invoice maker.',
    intro:
      'An electrician invoice should tell the customer which circuits, fixtures, or devices you worked on and what was completed. Put the service address and visit date near the top, then separate the service call, approved labor, fixtures or devices, and materials such as wire, breakers, or boxes. If a permit or inspection was part of the job, list it on its own line.',
    details: [
      'For a repair, describe the reported problem and the work completed in plain language, such as "replaced tripping 20A breaker in kitchen." For an install, name the fixture or device and the room so the customer can match each line to the job.',
      'Include your business name, license number if your state requires it on invoices, the invoice number, issue and due dates, subtotal, applicable tax, and total. Do not list work the customer declined as completed.',
    ],
    lineItems: [
      {
        label: 'Service call and troubleshooting',
        example: 'Example range: 1 visit \u00d7 $85\u2013$175',
      },
      {
        label: 'Outlet or switch replacement',
        example: 'Example range: 1 device \u00d7 $75\u2013$200',
      },
      {
        label: 'Light fixture or ceiling fan install',
        example: 'Example range: 1 fixture \u00d7 $125\u2013$350',
      },
      {
        label: 'Breaker replacement with parts',
        example: 'Example range: 1 breaker \u00d7 $150\u2013$350',
      },
    ],
    terms:
      'State whether payment is due when the work is complete or on a date agreed with the customer. For larger jobs, list any deposit already paid and the remaining balance. Add your own Venmo, Cash App, PayPal, or Zelle instructions only when you accept that method, and keep the due date consistent with your written estimate.',
    faq: [
      {
        question: 'Should an electrician invoice list permit fees separately?',
        answer:
          'Yes. A separate permit or inspection line makes it clear which part of the total went to the permit and which part was your labor and materials.',
      },
      {
        question: 'How detailed should electrical work descriptions be?',
        answer:
          'Name the room, circuit, fixture, or device and what you did, so the customer can connect every line to work they saw.',
      },
    ],
    relatedTrades: ['hvac', 'handyman'],
    priceContext:
      'Illustrative Florida examples only. Access, materials, permit requirements, and service area change actual prices; use the prices you agreed with your customer.',
  },
  'general-contractor': {
    slug: 'general-contractor',
    trade: 'General contractor',
    eyebrow: 'PaidQuick / trade template',
    title: 'General Contractor Invoice Template: Free PDF, No Signup | PaidQuick',
    h1: 'Free General Contractor Invoice Template',
    lead: 'Bill each phase, subcontracted trade, materials and approved change orders on their own lines, show the payments already received, and download a clean PDF free. No signup or account.',
    description:
      'Free general contractor invoice template: what to include, a worked $9,600 bathroom remodel with a deposit, progress payment and change order, and a free invoice maker. No signup.',
    intro:
      'A general contractor invoice works best when it follows the phases of the job. Name the project and address, then bill each completed phase or progress payment on its own line: demolition, framing, rough-ins, finishes, materials, and subcontracted work. Show the deposit already received and the balance due so the client always knows where the project stands.',
    details: [
      'For progress billing, say which phase or percentage of the contract this invoice covers and what is still ahead. Attach or reference the signed estimate or change orders so every added cost has an approval behind it.',
      'List materials you purchased separately from labor, and name subcontracted trades such as electrical or plumbing. Include the invoice number, issue and due dates, subtotal, applicable tax, payments received, and balance due.',
    ],
    lineItems: [
      {
        label: 'Demolition and haul-away (tub surround, tile, vanity)',
        example: '1 phase × $1,400.00 = $1,400.00',
      },
      {
        label: 'Plumbing rough-in and fixture set (plumbing subcontractor)',
        example: '1 phase × $1,850.00 = $1,850.00',
      },
      {
        label: 'Electrical: GFCI outlet, exhaust fan, vanity light (electrical subcontractor)',
        example: '1 phase × $950.00 = $950.00',
      },
      {
        label: 'Cement board, tile, drywall patch and paint (labor)',
        example: '1 phase × $2,600.00 = $2,600.00',
      },
      {
        label: 'Materials per receipts (tile, cement board, vanity, fixtures)',
        example: '1 lot × $2,300.00 = $2,300.00',
      },
      {
        label: 'Approved change order: recessed shower niche',
        example: '1 change × $500.00 = $500.00',
      },
    ],
    terms:
      "Match the terms in your signed contract: deposit at signing, progress payments by phase, and final payment at completion. Label each invoice as the deposit, a progress bill, or the final balance, and show every payment already received and the remaining balance. Some states limit how much a contractor can collect up front or require specific contract wording, so check your state's rules. Add your own Venmo, Cash App, PayPal, or Zelle instructions only when you accept them; large balances may need a method with higher limits. PaidQuick does not add any fees to this free invoice maker; your payment provider may have its own.",
    faq: [
      {
        question: 'What should a general contractor invoice include?',
        answer:
          'Your business name and contact details (and your license number if your state requires it on paperwork), the client and project address, an invoice number and dates, which payment this is (deposit, progress bill or final), each phase, subcontracted trade and materials line, approved change orders, the payments already received, and the balance due.',
      },
      {
        question: 'How do I show a deposit and progress payments on a contractor invoice?',
        answer:
          'Free invoice lines cannot be negative, so bill the remaining balance as one line (for example "Hall bathroom remodel, final balance") and write the full math in the notes: contract total, approved change orders, each payment received with its date, and the balance due. With PaidQuick Pro, you can record the deposit and each payment you receive, and the balance updates for you.',
      },
      {
        question: 'Should change orders go on the invoice?',
        answer:
          'Yes. Put each approved change order on its own dated line with the same number and description as the change order the client approved, and show the original contract amount and the new total. Do not fold the extra cost into the original phases. With PaidQuick Pro, the client approves a change order from a link and it carries into the invoice.',
      },
      {
        question: 'Should I list subcontractor work and materials separately?',
        answer:
          'Usually, yes. Naming the trade (plumbing, electrical, HVAC) on its own line shows the client who did what, and materials on their own line make the invoice easy to check against the contract. If your contract is one fixed price, bill by phase and keep the detail in the descriptions. How materials are priced should follow your contract.',
      },
      {
        question: 'What about permit fees and lien waivers?',
        answer:
          "If your contract says the client pays for permits, put the permit fee on its own line. Some clients or lenders ask for a lien waiver with each payment; the rules and forms vary by state, so follow your state's requirements and talk to a licensed attorney if you are unsure.",
      },
      {
        question: 'Is the general contractor invoice template free?',
        answer:
          'Yes. The invoice maker is free, needs no signup, and downloads a PDF. Open it from this page and it starts with general contractor sample lines you can edit or delete. PaidQuick does not add fees; your payment app may have its own.',
      },
    ],
    whatToInclude: {
      heading: 'What to put on a general contractor invoice',
      items: [
        {
          label: 'Your business and the client',
          body: 'Business name, phone or email, your license number if your state requires it on invoices, the client name, and the project address.',
        },
        {
          label: 'Invoice number, dates and type',
          body: 'An invoice number, the issue date, the due date as a calendar date, and whether this is the deposit, a progress bill (name the phase), or the final invoice.',
        },
        {
          label: 'Each phase of the job',
          body: 'Completed phases on their own lines, such as demolition, rough-ins, drywall and tile, and finishes, so the client can match the bill to the payment schedule in the contract.',
        },
        {
          label: 'Subcontracted trades',
          body: 'Plumbing, electrical, HVAC or other work you hired out, named on its own line so the client sees who did what.',
        },
        {
          label: 'Materials and permits',
          body: 'Materials per receipts or as agreed in the contract, and permit fees on their own line if the contract says the client pays them.',
        },
        {
          label: 'Change orders, payments and how to pay you',
          body: 'Approved change orders on numbered, dated lines, the contract total, every payment received with its date, the balance due, and the payment methods you accept (Zelle, PayPal, Venmo, Cash App).',
        },
      ],
    },
    workedExample: {
      heading:
        'Worked example: a $9,600 bathroom remodel with a deposit, a progress payment and a change order',
      intro:
        'Example job: a general contractor remodels a hall bathroom: demolition, plumbing and electrical by subcontractors, cement board and tile, and new fixtures. The signed contract was $9,100. The client paid a $3,000 deposit at signing and a $3,000 progress payment after the rough-in inspection, and approved one $500 change order for a shower niche. This is the final invoice.',
      lines: [
        {
          description: 'Demolition: remove tub surround, tile and vanity; haul-away',
          quantity: '1 phase',
          rate: '$1,400.00',
          amount: '$1,400.00',
        },
        {
          description: 'Plumbing rough-in, new valve and fixture set (plumbing subcontractor)',
          quantity: '1 phase',
          rate: '$1,850.00',
          amount: '$1,850.00',
        },
        {
          description:
            'Electrical: GFCI outlet, exhaust fan and vanity light (electrical subcontractor)',
          quantity: '1 phase',
          rate: '$950.00',
          amount: '$950.00',
        },
        {
          description: 'Cement board, wall and floor tile, drywall patch and paint (labor)',
          quantity: '1 phase',
          rate: '$2,600.00',
          amount: '$2,600.00',
        },
        {
          description: 'Materials per receipts: tile, cement board, vanity, fixtures',
          quantity: '1 lot',
          rate: '$2,300.00',
          amount: '$2,300.00',
        },
        {
          description: 'Change order #1 (approved Nov 12): recessed shower niche',
          quantity: '1 change',
          rate: '$500.00',
          amount: '$500.00',
        },
      ],
      total: '$9,600.00',
      notes:
        'Contract: $9,100.00. Change order #1 (shower niche): $500.00. Job total: $9,600.00. Paid: deposit $3,000.00 (Oct 27) and progress payment $3,000.00 (Nov 10). Balance due: $3,600.00 by the due date. Pay by Zelle (details below).',
      takeaways: [
        'Sample numbers for the format only. Use the scope, payment schedule and prices in your signed contract.',
        'On a free invoice, bill one line at the balance (for example "Hall bathroom remodel, final balance after $6,000 paid", $3,600) and keep the itemized phases and the full math in the notes, because free lines cannot be negative.',
        'The change order sits on its own numbered, dated line, so the client can see exactly why the job total is $500 more than the contract.',
      ],
    },
    depositTips: {
      heading: 'Deposit and progress payment tips for general contractors',
      paragraphs: [
        'Remodels and repairs usually mean ordering materials and booking subcontractors before work starts. A deposit at signing covers that and holds your place on the schedule. Write the amount, what it covers and when it is due in the contract.',
        "Some states cap how much a home improvement contractor can collect before work starts, or require specific contract wording about deposits. Check your state's rules (often through the state contractor licensing board) before you set the amount.",
        'For longer jobs, tie progress payments to milestones the client can see (demolition done, rough-in inspection passed, tile set) rather than to dates. Each progress invoice should name the milestone, the amount, everything paid so far, and what is left.',
        'With PaidQuick Pro, an estimate can ask for a deposit the client approves from a link; once you confirm you received it, it carries to the invoice, and you can record each progress payment so the balance stays current.',
      ],
    },
    changeOrderTips: {
      heading: 'Change orders: get the yes before the extra work',
      paragraphs: [
        "On a remodel, scope changes are normal: a niche in the shower, a different vanity, rotted subfloor found under the old tub. Before you do the extra work, write down what changes, the price and any schedule impact, and get the client's approval in writing.",
        'Number your change orders and put each one on the invoice as its own dated line ("Change order #1 (Nov 12): recessed shower niche") instead of raising the price of the original phases. Show the original contract amount and the new total so the math is easy to follow.',
        'With PaidQuick Pro you can send a change order from the estimate; the client approves or declines it from a link, and approved changes carry into the invoice.',
      ],
    },
    relatedTrades: ['handyman', 'painting', 'roofing'],
    priceContext:
      'Illustrative sample prices only. Project size, materials, permits, subcontractor rates and location change a quote; use the prices in your signed contract.',
  },
  'tree-service': {
    slug: 'tree-service',
    trade: 'Tree service',
    eyebrow: 'PaidQuick / trade template',
    title: 'Free Tree Service Invoice Template | PaidQuick',
    description:
      'Make a tree service invoice for trimming, removal, stump grinding, and haul-away with sample ranges, payment terms, and a free invoice maker.',
    intro:
      'A tree service invoice should identify each tree or area you worked on and what you did. Note the property address and job date, then list trimming, removal, stump grinding, and debris haul-away separately. Describing the tree (for example "oak, back yard, about 40 ft") helps the customer confirm the work without a phone call.',
    details: [
      'If equipment such as a bucket truck or crane was needed, show it as its own line only when it was part of the agreed price. Note storm or emergency work, and any permit the city required, so the record makes sense later.',
      'Include your business name and contact details, invoice number, issue and due dates, subtotal, applicable tax, and total. Mention insurance or certification only if it is accurate and current.',
    ],
    lineItems: [
      {
        label: 'Tree trimming (medium tree)',
        example: 'Example range: 1 tree \u00d7 $250\u2013$700',
      },
      {
        label: 'Tree removal (medium tree)',
        example: 'Example range: 1 tree \u00d7 $500\u2013$1,500',
      },
      { label: 'Stump grinding', example: 'Example range: 1 stump \u00d7 $100\u2013$300' },
      { label: 'Debris haul-away', example: 'Example range: 1 load \u00d7 $75\u2013$250' },
    ],
    terms:
      'State whether payment is due when the job is finished or on a later date you agreed. For large removals, show any deposit already paid. Add your own Venmo, Cash App, PayPal, or Zelle instructions only when you accept that method, and put the actual due date on the invoice.',
    faq: [
      {
        question: 'Should each tree be its own line on the invoice?',
        answer:
          'For removals and big trims, yes. One line per tree or area makes the total easy to check and avoids disputes about what was included.',
      },
      {
        question: 'Can I add a charge for haul-away?',
        answer:
          'Yes, if it was part of the agreed price. List it separately so the customer can see it was included and not a surprise.',
      },
    ],
    relatedTrades: ['landscaping', 'lawn-care'],
    priceContext:
      'Illustrative Florida examples only. Tree size, location, access, and equipment needs change actual prices; use your quoted prices.',
  },
  flooring: {
    slug: 'flooring',
    trade: 'Flooring',
    eyebrow: 'PaidQuick / trade template',
    title: 'Free Flooring Invoice Template | PaidQuick',
    description:
      'Invoice flooring installs with square footage, materials, removal, and prep lines, Florida sample ranges, and the free PaidQuick invoice maker.',
    intro:
      'A flooring invoice is clearest when it is built on square footage. Name the rooms and the flooring type, then list removal of the old floor, subfloor prep, installation labor per square foot, materials, and trim or transitions on separate lines. Customers can check the math when the area and rate are both shown.',
    details: [
      'Say who supplied the flooring. If the customer bought the material, bill only your labor and supplies; if you supplied it, list the product and quantity. Note furniture moving or disposal fees only if they were part of the estimate.',
      'Include the invoice number, issue and due dates, subtotal, applicable tax, deposit received, and balance due. Keep the square footage consistent with your estimate or explain any difference.',
    ],
    lineItems: [
      { label: 'Old flooring removal', example: 'Example: 400 sq ft \u00d7 $1.75 = $700.00' },
      { label: 'LVP installation labor', example: 'Example: 400 sq ft \u00d7 $3.00 = $1,200.00' },
      {
        label: 'Subfloor leveling and prep',
        example: 'Example range: 1 job \u00d7 $150\u2013$600',
      },
      {
        label: 'Baseboard and transition trim',
        example: 'Example range: 1 job \u00d7 $150\u2013$500',
      },
    ],
    terms:
      'Match the deposit and final payment terms in your estimate, and show any deposit already received. State when the balance is due. Add your own Venmo, Cash App, PayPal, or Zelle instructions only when you accept that method.',
    faq: [
      {
        question: 'Should a flooring invoice show square footage?',
        answer:
          'Yes. Showing the square footage and the rate per square foot lets the customer verify the total quickly.',
      },
      {
        question: 'What if the customer supplied the flooring?',
        answer:
          'Note that the customer supplied the material and bill only your installation labor, prep, and any supplies you provided.',
      },
    ],
    relatedTrades: ['painting', 'general-contractor'],
    priceContext:
      'Illustrative Florida examples only. Material type, room layout, subfloor condition, and service area change actual prices; use your agreed rates.',
  },
  moving: {
    slug: 'moving',
    trade: 'Moving',
    eyebrow: 'PaidQuick / trade template',
    title: 'Free Moving Invoice Template | PaidQuick',
    description:
      'Create a moving invoice with crew hours, truck, packing, and mileage lines, sample ranges, payment terms, and the free PaidQuick invoice maker.',
    intro:
      'A moving invoice should show how the price was built. List the pickup and drop-off addresses, the move date, crew size, and hours, then separate the truck, packing materials, stairs or long-carry fees, and travel or mileage. When the customer can see the hours and the rate, the total is easy to accept.',
    details: [
      'For hourly moves, write the start and finish times or the total billed hours. For flat-rate moves, describe what the price included, such as the number of rooms or large items, so extras are easy to explain.',
      'Include your business name and contact details, invoice number, issue and due dates, deposit received, subtotal, and total. Note any items the customer asked you not to move.',
    ],
    lineItems: [
      { label: '2-person crew, labor', example: 'Example: 4 hours \u00d7 $120.00 = $480.00' },
      { label: 'Truck and fuel', example: 'Example range: 1 truck \u00d7 $100\u2013$250' },
      {
        label: 'Packing materials',
        example: 'Example range: 1 materials line \u00d7 $40\u2013$200',
      },
      { label: 'Stairs or long-carry fee', example: 'Example range: 1 fee \u00d7 $50\u2013$150' },
    ],
    terms:
      'Moves are usually paid when the job is finished. State the due date and show any booking deposit already received. Add your own Venmo, Cash App, PayPal, or Zelle instructions only when you accept that method.',
    faq: [
      {
        question: 'How do I invoice an hourly move?',
        answer:
          'List the crew size, the hours worked, and the hourly rate, then add the truck, materials, and any agreed fees as separate lines.',
      },
      {
        question: 'Should the booking deposit appear on the invoice?',
        answer:
          'Yes. Show the deposit as already paid so the customer sees exactly what is left to pay.',
      },
    ],
    relatedTrades: ['junk-removal', 'cleaning'],
    priceContext:
      'Illustrative Florida examples only. Distance, crew size, home size, and access change actual prices; use your quoted prices.',
  },
  'pest-control': {
    slug: 'pest-control',
    trade: 'Pest control',
    eyebrow: 'PaidQuick / trade template',
    title: 'Free Pest Control Invoice Template | PaidQuick',
    description:
      'Bill pest control treatments and recurring service plans with a clear invoice, sample ranges, payment terms, and the free PaidQuick invoice maker.',
    intro:
      'A pest control invoice should say what was treated and when. List the service address, treatment date, and the type of service, such as a quarterly general pest treatment, termite inspection, or rodent exclusion. For recurring plans, state the service period the invoice covers.',
    details: [
      'Separate the initial treatment from follow-up visits and any one-time add-ons. If you note the areas treated, keep it simple and accurate, such as "interior baseboards, exterior perimeter, garage."',
      'Include your business name, any license number your state requires, invoice number, issue and due dates, subtotal, applicable tax, and total.',
    ],
    lineItems: [
      {
        label: 'Initial general pest treatment',
        example: 'Example range: 1 service \u00d7 $125\u2013$250',
      },
      { label: 'Quarterly service visit', example: 'Example range: 1 visit \u00d7 $85\u2013$150' },
      { label: 'Termite inspection', example: 'Example range: 1 inspection \u00d7 $75\u2013$150' },
      {
        label: 'Rodent exclusion and traps',
        example: 'Example range: 1 job \u00d7 $200\u2013$600',
      },
    ],
    terms:
      'For one-time treatments, state whether payment is due on completion or by a set date. For recurring plans, repeat the plan, the service period, and the due date on every invoice. Add your own Venmo, Cash App, PayPal, or Zelle instructions only when you accept that method.',
    faq: [
      {
        question: 'How do I invoice a recurring pest control plan?',
        answer:
          'Name the plan, the visit or service period covered, and the price, and use the same layout each time so the customer recognizes it.',
      },
      {
        question: 'Should follow-up visits be separate lines?',
        answer:
          'Yes, when they are billed separately. If follow-ups are included in the price, add a note that says so.',
      },
    ],
    relatedTrades: ['lawn-care', 'cleaning'],
    priceContext:
      'Illustrative Florida examples only. Home size, pest type, and treatment plan change actual prices; use your agreed prices.',
  },
  carpentry: {
    slug: 'carpentry',
    trade: 'Carpentry',
    eyebrow: 'PaidQuick / trade template',
    title: 'Free Carpentry Invoice Template | PaidQuick',
    description:
      'Make a carpentry invoice for trim, cabinets, decks, and repairs with labor, materials, sample ranges, and the free PaidQuick invoice maker.',
    intro:
      'A carpentry invoice should describe what you built or repaired and where. List the address and dates, then separate labor, lumber and hardware, finishing, and any haul-away. For custom work, a short description of the piece, such as "built-in shelving, living room, 8 ft," helps the client match the invoice to the job.',
    details: [
      'Bill labor by the hour or by the job, as you agreed in the estimate. Keep materials on their own line, and say whether the price includes stain, paint, or finish.',
      'Include the invoice number, issue and due dates, deposit received, subtotal, applicable tax, and balance due.',
    ],
    lineItems: [
      {
        label: 'Trim and baseboard install',
        example: 'Example: 100 linear ft \u00d7 $5.00 = $500.00',
      },
      { label: 'Carpentry labor', example: 'Example: 8 hours \u00d7 $75.00 = $600.00' },
      {
        label: 'Lumber and hardware',
        example: 'Example range: 1 materials line \u00d7 $150\u2013$900',
      },
      { label: 'Door hang and adjust', example: 'Example range: 1 door \u00d7 $125\u2013$300' },
    ],
    terms:
      'Match the deposit and final payment terms in your estimate, and show any deposit already paid. State when the balance is due. Add your own Venmo, Cash App, PayPal, or Zelle instructions only when you accept that method.',
    faq: [
      {
        question: 'Should carpentry materials be billed separately?',
        answer:
          'Yes. Listing lumber and hardware separately from labor makes it clear what the client paid for materials and what they paid for your time.',
      },
      {
        question: 'Can I bill custom work as one line?',
        answer:
          'You can, but a short description of what was built and where makes a single-line invoice much easier for the client to approve.',
      },
    ],
    relatedTrades: ['handyman', 'flooring'],
    priceContext:
      'Illustrative Florida examples only. Materials, design, and job size change actual prices; use your quoted prices.',
  },
  fencing: {
    slug: 'fencing',
    trade: 'Fencing',
    eyebrow: 'PaidQuick / trade template',
    title: 'Free Fence Installation Invoice Template | PaidQuick',
    description:
      'Invoice fence installs and repairs with linear footage, gates, removal, and materials, Florida sample ranges, and a free invoice maker.',
    intro:
      'A fence invoice is easiest to check when it uses linear feet. Name the property and fence type, then list installation by the foot, gates, removal of the old fence, and materials or concrete on separate lines. Note the fence height and material, such as "6 ft wood privacy" or "4 ft aluminum."',
    details: [
      'If a permit or HOA approval was part of the job, list the permit fee separately. For repairs, describe the section repaired and the number of posts or panels replaced.',
      'Include the invoice number, issue and due dates, deposit received, subtotal, applicable tax, and balance due.',
    ],
    lineItems: [
      {
        label: '6 ft wood privacy fence, installed',
        example: 'Example: 150 linear ft \u00d7 $35.00 = $5,250.00',
      },
      { label: 'Walk gate with hardware', example: 'Example range: 1 gate \u00d7 $250\u2013$600' },
      {
        label: 'Old fence removal and haul-away',
        example: 'Example: 150 linear ft \u00d7 $5.00 = $750.00',
      },
      { label: 'Post replacement', example: 'Example range: 1 post \u00d7 $75\u2013$175' },
    ],
    terms:
      'Fence jobs often take a deposit before materials are ordered. Show the deposit already received and the balance due at completion. Add your own Venmo, Cash App, PayPal, or Zelle instructions only when you accept that method.',
    faq: [
      {
        question: 'Should a fence invoice show linear feet?',
        answer:
          'Yes. Linear feet times the rate is how most fence prices are built, so showing both lets the client check the total.',
      },
      {
        question: 'Do gates go on separate lines?',
        answer:
          'Yes. Gates usually cost more than a fence section, so a separate line keeps the total easy to follow.',
      },
    ],
    relatedTrades: ['landscaping', 'general-contractor'],
    priceContext:
      'Illustrative Florida examples only. Material, height, terrain, and permits change actual prices; use your quoted prices.',
  },
  drywall: {
    slug: 'drywall',
    trade: 'Drywall',
    eyebrow: 'PaidQuick / trade template',
    title: 'Free Drywall Invoice Template | PaidQuick',
    description:
      'Bill drywall hanging, finishing, and patch repairs with a clear invoice, sample ranges, payment terms, and the free PaidQuick invoice maker.',
    intro:
      'A drywall invoice should show the area and the level of finish. Name the rooms, then list hanging, taping and finishing, texture, and patch repairs on separate lines. For new work, square footage or sheet count makes the total easy to check; for repairs, describe each patch and its size.',
    details: [
      'Say whether priming or painting is included or left for another trade. If you removed damaged drywall, list demolition and disposal separately when they were part of the estimate.',
      'Include the invoice number, issue and due dates, deposit received, subtotal, applicable tax, and balance due.',
    ],
    lineItems: [
      { label: 'Hang drywall (labor)', example: 'Example: 500 sq ft \u00d7 $1.00 = $500.00' },
      { label: 'Tape, mud and finish', example: 'Example: 500 sq ft \u00d7 $1.25 = $625.00' },
      { label: 'Small patch repair', example: 'Example range: 1 patch \u00d7 $100\u2013$250' },
      { label: 'Texture match', example: 'Example range: 1 room \u00d7 $150\u2013$450' },
    ],
    terms:
      'State whether payment is due on completion or by a later date agreed with the client, and show any deposit already received. Add your own Venmo, Cash App, PayPal, or Zelle instructions only when you accept that method.',
    faq: [
      {
        question: 'How do I invoice drywall repairs?',
        answer:
          'List each repair with its location and rough size, such as "ceiling patch, hallway, about 2 x 2 ft," and its price.',
      },
      {
        question: 'Should painting be on a drywall invoice?',
        answer:
          'Only if you did the painting. Otherwise, add a note that the walls are finished and ready for paint.',
      },
    ],
    relatedTrades: ['painting', 'handyman'],
    priceContext:
      'Illustrative Florida examples only. Area, finish level, and access change actual prices; use your agreed prices.',
  },
  'appliance-repair': {
    slug: 'appliance-repair',
    trade: 'Appliance repair',
    eyebrow: 'PaidQuick / trade template',
    title: 'Free Appliance Repair Invoice Template | PaidQuick',
    description:
      'Create an appliance repair invoice with diagnostic, labor, and parts lines, Florida sample ranges, payment terms, and a free invoice maker.',
    intro:
      'An appliance repair invoice should identify the appliance and what was fixed. Include the brand and type, such as "Whirlpool top-load washer," the problem reported, and the repair completed. Separate the diagnostic fee, repair labor, and each replacement part so the customer can see where the money went.',
    details: [
      'If the diagnostic fee is credited toward the repair, show the credit as its own line. If the customer declined the repair, bill only the diagnostic visit.',
      'Include the invoice number, visit date, due date, subtotal, applicable tax, and total. Keep any parts warranty language consistent with what you actually offer.',
    ],
    lineItems: [
      { label: 'Diagnostic visit', example: 'Example range: 1 visit \u00d7 $75\u2013$150' },
      { label: 'Repair labor', example: 'Example range: 1 repair \u00d7 $100\u2013$250' },
      { label: 'Replacement part', example: 'Example range: 1 part \u00d7 $40\u2013$300' },
      { label: 'Diagnostic fee credit', example: 'Example range: 1 credit \u00d7 $75\u2013$150' },
    ],
    terms:
      'Appliance repairs are usually paid when the work is done. State the due date and add your own Venmo, Cash App, PayPal, or Zelle instructions only when you accept that method.',
    faq: [
      {
        question: 'Should the diagnostic fee be separate from the repair?',
        answer:
          'Yes. A separate line makes it clear what the visit cost, and a credit line shows when it was applied to the repair.',
      },
      {
        question: 'What appliance details go on the invoice?',
        answer:
          'The brand, the type of appliance, and the problem fixed. A model number is helpful if you have it.',
      },
    ],
    relatedTrades: ['hvac', 'electrician'],
    priceContext:
      'Illustrative Florida examples only. Appliance type, brand, and part prices change actual costs; use your quoted prices.',
  },
  photography: {
    slug: 'photography',
    trade: 'Photography',
    eyebrow: 'PaidQuick / trade template',
    title: 'Free Photography Invoice Template | PaidQuick',
    description:
      'Invoice photo sessions, events, edits, and prints with a clear photography invoice, sample ranges, deposits, and a free invoice maker.',
    intro:
      'A photography invoice should say what the client is paying for: the session or event, the hours of coverage, the number of edited images, and any prints or albums. Name the shoot date and location, and show the booking retainer already paid so the remaining balance is clear.',
    details: [
      'List extras such as additional hours, rush editing, travel, or a second shooter as separate lines. If the delivery date of the gallery matters, add it to the notes.',
      'Include the invoice number, issue and due dates, retainer received, subtotal, applicable tax, and balance due.',
    ],
    lineItems: [
      {
        label: 'Portrait session (1 hour)',
        example: 'Example range: 1 session \u00d7 $150\u2013$400',
      },
      { label: 'Event coverage', example: 'Example: 4 hours \u00d7 $175.00 = $700.00' },
      { label: 'Edited digital images', example: 'Example range: 1 gallery \u00d7 $100\u2013$400' },
      { label: 'Travel fee', example: 'Example range: 1 trip \u00d7 $25\u2013$100' },
    ],
    terms:
      'Many photographers take a retainer to book the date and collect the balance before or at the shoot. Show the retainer as already paid and state when the balance is due. Add your own Venmo, Cash App, PayPal, or Zelle instructions only when you accept that method.',
    faq: [
      {
        question: 'How do I show a booking retainer?',
        answer:
          'List the full package price, then show the retainer already paid and the balance due.',
      },
      {
        question: 'Should the number of edited photos be on the invoice?',
        answer:
          'Yes. Stating how many edited images are included avoids confusion when the gallery is delivered.',
      },
    ],
    relatedTrades: ['mobile-detailing', 'cleaning'],
    priceContext:
      'Illustrative Florida examples only. Session length, editing, and travel change actual prices; use your package prices.',
  },
  'dog-grooming': {
    slug: 'dog-grooming',
    trade: 'Dog grooming',
    eyebrow: 'PaidQuick / trade template',
    title: 'Free Dog Grooming Invoice Template | PaidQuick',
    description:
      'Make a dog grooming invoice for baths, full grooms, nail trims, and add-ons, with sample ranges and the free PaidQuick invoice maker.',
    intro:
      "A dog grooming invoice should name the pet and the services. List the dog's name and size, the appointment date, and each service, such as bath and brush, full groom, nail trim, or teeth brushing. For mobile grooming, show the trip fee separately.",
    details: [
      "Note extra charges, such as de-matting or flea treatment, only when the owner approved them. Keep the dog's name on every line or in the header so owners with several pets can tell the invoices apart.",
      'Include your business name and contact details, invoice number, appointment date, due date, subtotal, applicable tax, and total.',
    ],
    lineItems: [
      { label: 'Full groom (medium dog)', example: 'Example range: 1 groom \u00d7 $60\u2013$110' },
      { label: 'Bath and brush', example: 'Example range: 1 bath \u00d7 $35\u2013$70' },
      { label: 'Nail trim', example: 'Example range: 1 service \u00d7 $15\u2013$30' },
      { label: 'Mobile trip fee', example: 'Example range: 1 trip \u00d7 $15\u2013$40' },
    ],
    terms:
      'Grooming is usually paid at pickup or when the appointment ends. State the due date and add your own Venmo, Cash App, PayPal, or Zelle instructions only when you accept that method.',
    faq: [
      {
        question: "Should the dog's name be on the invoice?",
        answer:
          'Yes. It helps owners with more than one pet and makes your records easier to search.',
      },
      {
        question: 'How do I bill extra services like de-matting?',
        answer:
          'Add each approved extra as its own line with its price so the owner sees exactly what was added.',
      },
    ],
    relatedTrades: ['cleaning', 'mobile-detailing'],
    priceContext:
      'Illustrative Florida examples only. Breed, size, coat condition, and travel change actual prices; use your own price list.',
  },
};

export const invoiceTemplateSlugs = Object.keys(invoiceTemplatePages) as InvoiceTemplateSlug[];
