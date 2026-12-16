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
  | 'remodeling'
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
      {
        label: 'Living room: patch, sand, spot-prime, two coats on walls',
        example: '1 room × $720.00 = $720.00',
      },
      {
        label: 'Hallway: walls and baseboards, prep and two coats',
        example: '1 area × $445.00 = $445.00',
      },
      { label: 'Interior doors: both sides, two coats', example: '5 doors × $85.00 = $425.00' },
      {
        label: 'Primer and paint materials (allowance)',
        example: '1 allowance × $260.00 = $260.00',
      },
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
    title: 'Pressure Washing Invoice Template: Free PDF, No Signup | PaidQuick',
    h1: 'Free Pressure Washing Invoice Template',
    lead: 'Bill driveways, walkways, house washes and spot treatments on one clear invoice, add how the client pays you, and download the PDF free. No signup or account.',
    description:
      'Free pressure washing invoice template: what to put on it, a worked $525 driveway + house wash example, deposit and extra-work tips, and a free invoice maker. No signup.',
    intro:
      'A pressure washing invoice should name the property, service date, and areas cleaned so the client can confirm what was completed. Add your business details, the client’s details, invoice number, issue date, due date, subtotal, applicable tax, and total. Use separate lines for driveways, sidewalks, patios, decks, fences, building exteriors, or other surfaces. If the price reflects square footage, linear feet, a minimum service charge, or an access constraint, state that basis in the description or notes.',
    details: [
      'Record the service areas and any agreed preparation, such as moving light furniture or rinsing a specific section. If a treatment, detergent, stain treatment, or sealing step was included, show it separately so the invoice reflects more than just “pressure washing.”',
      'For commercial work, include the site contact or purchase-order reference when one exists. For residential work, a service address and a short description of the cleaned surfaces are usually enough to connect the invoice to the job.',
    ],
    lineItems: [
      {
        label: 'Driveway cleaning, 600 sq ft (surface cleaner)',
        example: '600 sq ft × $0.25 = $150.00',
      },
      { label: 'Front walkway and steps, 160 sq ft', example: '160 sq ft × $0.25 = $40.00' },
      { label: 'House soft wash, 1-story siding', example: '1 house × $300.00 = $300.00' },
      {
        label: 'Oil and rust spot treatment (driveway)',
        example: '1 treatment × $35.00 = $35.00',
      },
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
      {
        question: 'Should I bill by square foot or by area?',
        answer:
          'Either works if it matches your estimate. Square feet (for example "600 sq ft × $0.25") explains the price on flat surfaces like driveways; a flat price per area or per house is simpler for siding, decks and fences. Use the same basis on the invoice that the client approved.',
      },
      {
        question: 'How do I show a minimum charge?',
        answer:
          'If a small job falls under your minimum, bill one line such as "Minimum service charge (patio, 120 sq ft)" at your minimum price, so the client sees why the total is higher than the square-foot math.',
      },
      {
        question: 'What if the stains do not all come out?',
        answer:
          'Say so before you start and again in the invoice notes, for example "Old oil stains lightened, not fully removed, as discussed." Clear notes prevent a payment dispute later.',
      },
      {
        question: 'Is the pressure washing invoice template free?',
        answer:
          'Yes. The invoice maker is free, needs no signup, and downloads a PDF. Open it from this page and it starts with pressure washing sample lines you can edit or delete. PaidQuick does not add fees; your payment app may have its own.',
      },
    ],
    whatToInclude: {
      heading: 'What to put on a pressure washing invoice',
      items: [
        {
          label: 'Your business and the client',
          body: 'Business name, phone or email, the client name, and the property address. For property managers, add the unit or building and any work-order number.',
        },
        {
          label: 'Invoice number and dates',
          body: 'An invoice number, the issue date, the service date, and the due date written as a calendar date.',
        },
        {
          label: 'One line per surface',
          body: 'Driveway, walkway, patio, siding, deck, fence or roof each on its own line, with the size (square feet or linear feet) when that is how you priced it.',
        },
        {
          label: 'Method and treatments',
          body: 'Note surface cleaning versus soft wash, and put oil, rust, algae or mildew treatments and sealing on their own lines.',
        },
        {
          label: 'Minimums, access and extras',
          body: 'A minimum service charge, extra time for hard access, or approved add-ons, each with a short note and the date the client agreed.',
        },
        {
          label: 'Payments and how to pay you',
          body: 'Any deposit already paid, the balance due, and the payment methods you accept (Venmo, Cash App, Zelle, PayPal).',
        },
      ],
    },
    workedExample: {
      heading: 'Worked example: a $525 driveway and house wash',
      intro:
        'Example job: a pressure washing business cleans a 600 sq ft driveway and the front walkway, soft washes the siding of a 1-story house, and treats oil and rust spots on the driveway. No deposit was taken.',
      lines: [
        {
          description: 'Driveway cleaning, 600 sq ft (surface cleaner)',
          quantity: '600 sq ft',
          rate: '$0.25',
          amount: '$150.00',
        },
        {
          description: 'Front walkway and steps, 160 sq ft',
          quantity: '160 sq ft',
          rate: '$0.25',
          amount: '$40.00',
        },
        {
          description: 'House soft wash, 1-story siding',
          quantity: '1 house',
          rate: '$300.00',
          amount: '$300.00',
        },
        {
          description: 'Oil and rust spot treatment (driveway)',
          quantity: '1',
          rate: '$35.00',
          amount: '$35.00',
        },
      ],
      total: '$525.00',
      notes:
        'Service completed Nov 21. Old oil stains lightened, not fully removed, as discussed. Total due: $525.00 by the due date. Pay by Zelle or Venmo (details below).',
      takeaways: [
        'Sample numbers for the format only. Use the sizes and prices you agreed with your client.',
        'Writing the square feet on each flat surface shows how you reached the price, which heads off questions about the total.',
        'Put any stain that did not fully come out in the notes, so the client is not surprised when they look closely.',
      ],
    },
    depositTips: {
      heading: 'Deposit tips for pressure washing jobs',
      paragraphs: [
        'Most single-home driveway and house washes are paid when the job is done. A deposit makes sense for large jobs: commercial lots, multi-building complexes, or a deck clean followed by staining, where you buy stain or sealer and block a full day.',
        'Write the deposit amount, what it covers, and what happens if rain pushes the date when the client books. For long commercial jobs, bill in labeled stages instead of one large invoice at the end.',
        'With PaidQuick Pro, an estimate can ask for a deposit the client approves from a link; once you confirm the deposit, it carries over to the invoice and the balance is already worked out.',
      ],
    },
    changeOrderTips: {
      heading: 'Extra work: added surfaces, heavier stains, gutters on the day',
      paragraphs: [
        'Jobs grow on site: the client asks you to do the back patio too, the fence turns out to need a mildew treatment, or the gutters need brightening. Before you do the extra work, tell the client what it is and what it costs, and get a yes in writing, even a text.',
        'On the invoice, list it as its own line, for example "Approved extra (Nov 21): back patio, 220 sq ft", instead of raising the price of the original lines.',
        'With PaidQuick Pro you can send a change order from the estimate; the client approves or declines it from a link, and approved changes carry into the invoice.',
      ],
    },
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
    title: 'Roofing Invoice Template: Free PDF, No Signup | PaidQuick',
    h1: 'Free Roofing Invoice Template',
    lead: 'Bill tear-off, shingles, flashing, decking and the permit on their own lines, show the squares and the deposit already paid, and download the PDF free. No signup or account.',
    description:
      'Free roofing invoice template: what to put on it, a worked $10,450 re-roof example with squares, a $3,000 deposit and an approved decking change, deposit and change-order tips, and a free invoice maker. No signup.',
    intro:
      'A roofing invoice should identify the property, the roof area and the phase of work it covers. Reference the signed estimate or change order, show quantities in squares (1 square = 100 sq ft) or linear feet, and keep tear-off, materials, flashing, decking and the permit on separate lines. Clear line items help the homeowner connect the bill to the documented scope.',
    details: [
      'For repair work, describe the affected area and the specific repair completed without implying that an inspection guarantees future performance. For a larger project, label each invoice as the agreed deposit, progress milestone, or final balance.',
      'Include the job address, invoice number, issue date, due date, subtotal, applicable tax, and total. Mention a warranty only in the words and for the term you actually give in writing, and your license number where your state requires it.',
    ],
    lineItems: [
      {
        label: 'Tear off existing shingles (1 layer) and dispose, incl. dumpster',
        example: '18 squares × $90.00 = $1,620.00',
      },
      {
        label: 'Install architectural shingles with synthetic underlayment',
        example: '18 squares × $380.00 = $6,840.00',
      },
      {
        label: 'Replace drip edge, pipe boots and step flashing at chimney',
        example: '1 roof × $650.00 = $650.00',
      },
      {
        label: 'Install ridge vent',
        example: '40 ft × $12.00 = $480.00',
      },
      {
        label: 'Approved change: replace rotted roof decking (1/2 in plywood)',
        example: '6 sheets × $85.00 = $510.00',
      },
      {
        label: 'Roofing permit (city)',
        example: '1 permit × $350.00 = $350.00',
      },
    ],
    terms:
      'Use the deposit, milestone, and final-payment schedule in the signed roofing agreement, and identify the phase covered by this invoice. Show any deposit already paid and the balance due. Put the agreed due date and your own Venmo, Cash App, PayPal, or Zelle instructions on the invoice only when you accept that method. Sample amounts are not a quote.',
    faq: [
      {
        question: 'Should a roofing invoice reference the estimate?',
        answer:
          'Yes. Include the estimate, work-order, or change-order reference so the billed phase can be matched to the approved scope.',
      },
      {
        question: 'Should I bill by the square on a roofing invoice?',
        answer:
          'For tear-off and shingles, yes: most roofers quote by the square (100 sq ft), so showing "18 squares × rate" lets the homeowner check the invoice against the estimate. Flashing, vents and drip edge can go by the linear foot or as one line for the whole roof.',
      },
      {
        question: 'How do I bill rotted decking found during tear-off?',
        answer:
          'Agree on a per-sheet price in the estimate if you can. When you find bad decking, show the homeowner (photos help), get a yes in writing, even a text, and bill it on its own line, such as "Approved change: replace rotted decking, 6 sheets × $85".',
      },
      {
        question: 'How do I describe a progress invoice?',
        answer:
          'Name the milestone, work area, and materials covered, then show the deposit already paid, the balance, and the next due date stated in your agreement.',
      },
      {
        question: 'Can I put an insurance claim number on a roofing invoice?',
        answer:
          'Yes, if the homeowner asks for it: add the claim number in the notes and bill only the work you actually did, at the agreed price. Rules about insurance work and deductibles differ by state, so check your state’s rules before you agree to anything beyond that.',
      },
      {
        question: 'Is the roofing invoice template free?',
        answer:
          'Yes. The invoice maker is free, needs no signup, and downloads a PDF. Open it from this page and it starts with roofing sample lines you can edit or delete. PaidQuick does not add fees; your payment app may have its own.',
      },
    ],
    relatedTrades: ['general-contractor', 'handyman', 'hvac'],
    whatToInclude: {
      heading: 'What to put on a roofing invoice',
      items: [
        {
          label: 'Your business and the homeowner',
          body: 'Business name, phone or email, your license number where your state requires it, the homeowner’s name and the property address.',
        },
        {
          label: 'Invoice number, dates and estimate',
          body: 'An invoice number, the date the work was done, the due date as a calendar date, and the signed estimate or contract it follows.',
        },
        {
          label: 'Tear-off and the new roof, in squares',
          body: 'How many squares you tore off and how many layers, then the shingles and underlayment installed, each with its quantity and rate.',
        },
        {
          label: 'Flashing, vents and edges',
          body: 'Drip edge, pipe boots, step or chimney flashing and ridge vent on their own lines, so the homeowner sees what was replaced, not just "materials".',
        },
        {
          label: 'Decking, permit and disposal',
          body: 'Replaced decking per sheet (marked as an approved change if it was found during tear-off), the permit, and the dumpster or haul-away if it is not already in the tear-off price.',
        },
        {
          label: 'Deposit, balance and how to pay you',
          body: 'The deposit or progress payments already received, the balance due, and the payment methods you accept (Venmo, Cash App, Zelle, PayPal).',
        },
      ],
    },
    workedExample: {
      heading: 'Worked example: a $10,450 re-roof with a decking change',
      intro:
        'Example job: a roofer tears off one layer of shingles on an 18-square house and installs architectural shingles. During tear-off the crew finds 6 sheets of rotted decking; the homeowner approves the change by text before it is replaced. The homeowner paid a $3,000 deposit when signing.',
      lines: [
        {
          description: 'Tear off existing shingles (1 layer) and dispose, incl. dumpster',
          quantity: '18 squares',
          rate: '$90.00',
          amount: '$1,620.00',
        },
        {
          description: 'Install architectural shingles with synthetic underlayment',
          quantity: '18 squares',
          rate: '$380.00',
          amount: '$6,840.00',
        },
        {
          description: 'Replace drip edge, pipe boots and step flashing at chimney',
          quantity: '1 roof',
          rate: '$650.00',
          amount: '$650.00',
        },
        {
          description: 'Install ridge vent',
          quantity: '40 ft',
          rate: '$12.00',
          amount: '$480.00',
        },
        {
          description: 'Approved change: replace rotted roof decking (1/2 in plywood)',
          quantity: '6 sheets',
          rate: '$85.00',
          amount: '$510.00',
        },
        {
          description: 'Roofing permit (city)',
          quantity: '1 permit',
          rate: '$350.00',
          amount: '$350.00',
        },
      ],
      total: '$10,450.00',
      notes:
        'Job total: $10,450.00. Deposit received at signing: $3,000.00. Balance due: $7,450.00 by the due date. Decking change approved by text before the work. Pay by Zelle or check (details below).',
      takeaways: [
        'Sample numbers for the format only. Use the squares, materials and prices you agreed with your customer.',
        'On a free invoice, bill one line at the balance (for example "Re-roof per estimate, balance after $3,000 deposit", $7,450) and keep the full list and math in the notes, because free lines cannot be negative.',
        'Showing squares and the approved decking change on their own lines answers the two questions homeowners ask most: "how much roof?" and "why is it more than the estimate?"',
      ],
    },
    depositTips: {
      heading: 'Deposit and progress-payment tips for roofing jobs',
      paragraphs: [
        'Small repairs are usually paid when the job is done. On a re-roof you often order materials, a dumpster and the permit before the crew shows up, so many roofers ask for a deposit at signing and the balance at completion, or add a progress payment on larger jobs. Some states limit how much a contractor can collect up front, so check your state’s rules.',
        'Write the deposit amount, what it covers, and when the balance is due in the estimate the homeowner signs, and repeat it on every invoice so the math is easy to follow.',
        'With PaidQuick Pro, an estimate can ask for a deposit the customer approves from a link; once you confirm the deposit, it carries over to the invoice and the balance is already worked out.',
      ],
    },
    changeOrderTips: {
      heading: 'Change orders: rotted decking, extra layers, more flashing',
      paragraphs: [
        'Roofs hide surprises until the old shingles come off: soft decking, a second layer nobody mentioned, or flashing that has to be replaced. Put a per-sheet or per-square price for the likely ones in your estimate, and before you do the extra work, tell the homeowner what it is and what it costs, and get a yes in writing, even a text.',
        'On the invoice, list it as its own line, for example "Approved change (Nov 19): replace rotted decking, 6 sheets", instead of raising the price of the original lines.',
        'With PaidQuick Pro you can send a change order from the estimate; the customer approves or declines it from a link, and approved changes carry into the invoice.',
      ],
    },
  },
  hvac: {
    slug: 'hvac',
    trade: 'HVAC',
    eyebrow: 'PaidQuick / trade template',
    title: 'HVAC Invoice Template: Free PDF, No Signup | PaidQuick',
    h1: 'Free HVAC Invoice Template',
    lead: 'Bill the equipment, labor hours, install materials and permit on their own lines, put extra work the client approved on an "Approved change" line, show the deposit already paid, and download the PDF free. No signup or account.',
    description:
      'Free HVAC invoice template: what to put on it, a worked $3,130 ductless mini-split install example with equipment, labor hours, install kit, permit, an approved condensate-pump change and a $1,500 deposit, tips on diagnostic fees, refrigerant and maintenance visits, and a free invoice maker. No signup.',
    intro:
      'An HVAC invoice is clearer when it identifies the system you worked on and why you were there. Include the service address, the equipment (make, model and serial where you have them), the visit date and the work performed. Separate the diagnostic visit, labor, equipment, parts and refrigerant, and any extra work the customer approved, so the customer can follow the charge.',
    details: [
      'For a repair, describe the reported problem, what you found and the parts you installed, without promising a future outcome. For maintenance, name the visit and the system it covered. Add a work-order number if a property manager or customer gave you one.',
      'Show the invoice number, issue and due dates, subtotal, applicable tax and total. If the customer declined a recommended repair, do not bill it as completed work; you can note it as "recommended, declined" in the notes.',
    ],
    lineItems: [
      {
        label:
          '12,000 BTU ductless mini-split heat pump (outdoor + indoor unit, supplied by contractor)',
        example: '1 system × $1,650.00 = $1,650.00',
      },
      {
        label:
          'Install labor: mount indoor unit, set outdoor unit, run line set and drain, vacuum, start-up test',
        example: '8 hr × $110.00 = $880.00',
      },
      {
        label:
          'Install kit: 25 ft line set, line-hide cover, wall sleeve, pad and mounting hardware',
        example: '1 kit × $295.00 = $295.00',
      },
      {
        label: 'Approved change: condensate pump and 15 ft of drain line',
        example: '1 pump × $185.00 = $185.00',
      },
      { label: 'Mechanical permit (city fee)', example: '1 permit × $120.00 = $120.00' },
    ],
    terms:
      'Service calls and repairs are usually paid when the work is done; installs and replacements often take a deposit before equipment is ordered. Show any deposit already received and the balance due. Add your own Venmo, Cash App, PayPal, or Zelle instructions only when you accept that method. Sample amounts are not a quote.',
    faq: [
      {
        question: 'Should I charge a diagnostic fee on an HVAC invoice?',
        answer:
          'Only if you quoted one. Put it on its own line, such as "Diagnostic visit: no cooling". If you credit it toward the repair once the customer says yes, say so in the line description and set that line to $0 or leave it off, because free invoice lines cannot be negative.',
      },
      {
        question: 'How do I bill refrigerant on an HVAC invoice?',
        answer:
          'Give it its own line with the refrigerant type and the amount added, for example "Refrigerant added (R-410A), 2 lb × your price per lb". Bill only what you actually added, and keep your own service record of it. Leak search or repair labor goes on a separate line.',
      },
      {
        question: 'Should I bill HVAC labor by the hour or a flat rate?',
        answer:
          'Use whichever you quoted. For hourly work, show the hours and rate on the labor line (for example 8 hr × $110). For flat-rate work, name the job on the line, such as "Replace run capacitor, flat rate", so the customer can match it to your estimate.',
      },
      {
        question: 'How do I invoice a maintenance plan or seasonal tune-up?',
        answer:
          'Name the visit and the system on the line, such as "Spring AC tune-up, upstairs system", and note anything you recommended. On the free invoice maker, make a new invoice for each visit. With PaidQuick Pro, recurring invoices can repeat a maintenance plan on a schedule.',
      },
      {
        question: 'What equipment details belong on an HVAC invoice?',
        answer:
          'The make, model and serial number of the unit you serviced or installed, and where it is (for example "air handler, attic"). It helps the customer with warranty paperwork and helps you on the next visit.',
      },
      {
        question: 'Is the HVAC invoice template free?',
        answer:
          'Yes. The invoice maker is free, needs no signup, and downloads a PDF. Open it from this page and it starts with HVAC sample lines you can edit or delete. PaidQuick does not add fees; your payment app may have its own.',
      },
    ],
    relatedTrades: ['plumbing', 'electrician', 'roofing'],
    whatToInclude: {
      heading: 'What to put on an HVAC invoice',
      items: [
        {
          label: 'Your business and the client',
          body: 'Business name, phone or email, your HVAC or mechanical license number where your state requires it, the client’s name and the service address.',
        },
        {
          label: 'Invoice number, dates and work order',
          body: 'An invoice number, the date of the visit or the date the work was finished, the due date as a calendar date, and the estimate or work order it follows.',
        },
        {
          label: 'The equipment and what you found',
          body: 'The system or unit (make, model and serial where you have them) and where it is, the problem reported, and what you found, in plain words.',
        },
        {
          label: 'Labor, equipment, parts and refrigerant on separate lines',
          body: 'Labor as hours × rate or a named flat rate, each major part or unit on its own line, and refrigerant by type and amount added.',
        },
        {
          label: 'Fees on their own lines',
          body: 'Diagnostic fee, after-hours charge, permit and disposal of old equipment, each on its own line, and only when they were part of your quote.',
        },
        {
          label: 'Deposit, balance and how to pay you',
          body: 'The deposit already received, the balance due, and the payment methods you accept (Venmo, Cash App, Zelle, PayPal).',
        },
      ],
    },
    workedExample: {
      heading: 'Worked example: a $3,130 mini-split install with a condensate pump added',
      intro:
        'Example job: a homeowner wants heating and cooling in a garage that was turned into a home office. The HVAC contractor quotes a 12,000 BTU ductless mini-split heat pump, and the client pays a $1,500 deposit so the equipment can be ordered. The client’s electrician runs the dedicated circuit and bills for it separately. On install day the contractor finds the condensate drain cannot run downhill to the outside, shows the client, quotes $185 for a condensate pump and extra drain line, and gets a yes by text before doing it. The city mechanical permit was quoted as its own line.',
      lines: [
        {
          description:
            '12,000 BTU ductless mini-split heat pump (outdoor + indoor unit, supplied by contractor)',
          quantity: '1 system',
          rate: '$1,650.00',
          amount: '$1,650.00',
        },
        {
          description:
            'Install labor: mount indoor unit, set outdoor unit, run line set and drain, vacuum, start-up test',
          quantity: '8 hr',
          rate: '$110.00',
          amount: '$880.00',
        },
        {
          description:
            'Install kit: 25 ft line set, line-hide cover, wall sleeve, pad and mounting hardware',
          quantity: '1 kit',
          rate: '$295.00',
          amount: '$295.00',
        },
        {
          description: 'Approved change: condensate pump and 15 ft of drain line',
          quantity: '1 pump',
          rate: '$185.00',
          amount: '$185.00',
        },
        {
          description: 'Mechanical permit (city fee)',
          quantity: '1 permit',
          rate: '$120.00',
          amount: '$120.00',
        },
      ],
      total: '$3,130.00',
      notes:
        'Job total: $3,130.00. Deposit received to order the equipment: $1,500.00. Balance due: $1,630.00 by the due date. Condensate pump approved by text before the work. Dedicated electrical circuit by the client’s electrician, billed separately. Unit model and serial numbers and the manufacturer warranty papers left with the client. Pay by Zelle or Venmo (details below).',
      takeaways: [
        'Sample numbers for the format only. Use the equipment, hours and prices you agreed with your client, and add a permit line only if you pulled one.',
        'On a free invoice, bill one line at the balance (for example "Mini-split install per estimate, balance after $1,500 deposit", $1,630) and keep the full list and math in the notes, because free lines cannot be negative.',
        'Putting the condensate pump on its own "Approved change" line, instead of folding it into labor, shows the client exactly what changed and when they agreed to it.',
      ],
    },
    depositTips: {
      heading: 'Deposit tips for HVAC jobs',
      paragraphs: [
        'Most service calls and repairs, like a capacitor or a clogged drain line, are paid when the work is done. For installs and replacements, such as a mini-split, a new condenser or a full system, many HVAC contractors ask for a deposit that covers the equipment before they order it, and the balance when the system is running and the job is finished. Some states limit how much a contractor can collect up front, so check your state’s rules.',
        'Write the deposit amount, what it covers, and when the balance is due in the estimate the client approves, and repeat it on the invoice so the math is easy to follow.',
        'With PaidQuick Pro, an estimate can ask for a deposit the client approves from a link; once you confirm the deposit, it carries over to the invoice and the balance is already worked out.',
      ],
    },
    changeOrderTips: {
      heading: 'Change orders: drain problems, extra line set, a part that failed on start-up',
      paragraphs: [
        'HVAC jobs change once you are on site: the condensate drain has nowhere to go, the line set run is longer than measured, or a second part fails when you start the system back up. Before you do the extra work, tell the client what it is and what it costs, and get a yes in writing, even a text.',
        'On the invoice, list it as its own line, for example "Approved change (Dec 14): condensate pump and 15 ft of drain line", instead of raising the labor hours or parts on the original lines.',
        'With PaidQuick Pro you can send a change order from the estimate; the client approves or declines it from a link, and approved changes carry into the invoice.',
      ],
    },
  },
  plumbing: {
    slug: 'plumbing',
    trade: 'Plumbing',
    eyebrow: 'PaidQuick / trade template',
    title: 'Plumbing Invoice Template: Free PDF, No Signup | PaidQuick',
    h1: 'Free Plumbing Invoice Template',
    lead: 'Bill the service call, labor, parts and permit on their own lines, put extra work the client approved on an "Approved change" line, show the deposit already paid, and download the PDF free. No signup or account.',
    description:
      'Free plumbing invoice template: what to put on it, a worked $2,210 water heater replacement example with service call, labor hours, parts, permit, an approved shutoff-valve change and a $600 deposit, deposit and change-order tips, and a free invoice maker. No signup.',
    intro:
      'A plumbing invoice should tell the customer which fixture or line was serviced and what work was completed. Note the visit date and address, then separate diagnosis, labor, replacement parts, and any approved follow-up. If the work covered more than one issue, use a separate line for each so the total is easy to review.',
    details: [
      'For a replacement, identify the fixture or part and whether the client supplied it. Describe access or additional work only when it was part of the approved scope. A plain-language note is more useful than an unexplained service code.',
      'Include the work-order reference if one exists, your invoice number, due date, subtotal, applicable tax, and total. Keep any warranty or future-service language consistent with your actual agreement.',
    ],
    lineItems: [
      { label: 'Service call and leak diagnosis', example: '1 visit × $95.00 = $95.00' },
      {
        label: '50-gallon gas water heater (supplied by plumber)',
        example: '1 heater × $1,150.00 = $1,150.00',
      },
      {
        label: 'Remove old heater, install new, connect gas and water, test (labor)',
        example: '4 hr × $125.00 = $500.00',
      },
      {
        label: 'Install kit: expansion tank, flex connectors, vent fittings',
        example: '1 kit × $185.00 = $185.00',
      },
      {
        label: 'Approved change: replace corroded cold-water shutoff valve',
        example: '1 valve × $140.00 = $140.00',
      },
      { label: 'Water heater permit (city fee)', example: '1 permit × $80.00 = $80.00' },
      { label: 'Haul away and dispose of old heater', example: '1 haul-away × $60.00 = $60.00' },
    ],
    terms:
      'Small repairs are usually paid when the work is done; bigger jobs such as a water heater or repipe often take a deposit before equipment is ordered. Show any deposit already received and the balance due. Add your own Venmo, Cash App, PayPal, or Zelle instructions only when you accept that method. Sample amounts are not a quote.',
    faq: [
      {
        question: 'Should I put a service call fee on a plumbing invoice?',
        answer:
          'Only if you quoted one. Put it on its own line, such as "Service call and leak diagnosis". If you waive it when the client approves the repair, say so in the line description and set that line to $0 or leave it off, because free invoice lines cannot be negative.',
      },
      {
        question: 'Should I bill plumbing labor by the hour or a flat rate?',
        answer:
          'Use whichever you quoted. For hourly work, show the hours and rate on the labor line (for example 4 hr × $125). For flat-rate work, name the job on the line, such as "Replace kitchen faucet, flat rate", so the client can match it to your estimate.',
      },
      {
        question: 'How do I list parts on a plumbing invoice?',
        answer:
          'Give each major part its own line with its size or model, such as the water heater or a shutoff valve, and group small fittings into one materials or install-kit line. Show the price you charge the client; you do not have to show your cost.',
      },
      {
        question: 'How do I add an after-hours or emergency charge?',
        answer:
          'Put it on its own line, for example "After-hours call, Saturday 9 PM", and only charge it if the client was told the rate before you came out. Keep the rest of the job on normal lines so the extra is easy to see.',
      },
      {
        question: 'Should customer-supplied fixtures appear on the invoice?',
        answer:
          'Yes. Note that the customer supplied the fixture and list any installation labor or other agreed work separately.',
      },
      {
        question: 'Is the plumbing invoice template free?',
        answer:
          'Yes. The invoice maker is free, needs no signup, and downloads a PDF. Open it from this page and it starts with plumbing sample lines you can edit or delete. PaidQuick does not add fees; your payment app may have its own.',
      },
    ],
    relatedTrades: ['hvac', 'handyman', 'general-contractor'],
    whatToInclude: {
      heading: 'What to put on a plumbing invoice',
      items: [
        {
          label: 'Your business and the client',
          body: 'Business name, phone or email, your plumbing license number where your state requires it, the client’s name and the service address.',
        },
        {
          label: 'Invoice number, dates and work order',
          body: 'An invoice number, the date of the visit or the date the work was finished, the due date as a calendar date, and the estimate or work order it follows.',
        },
        {
          label: 'What you serviced and where',
          body: 'The fixture, drain or line and its location (for example "water heater, garage" or "kitchen sink drain"), and what you found, in plain words.',
        },
        {
          label: 'Labor and parts on separate lines',
          body: 'Labor as hours × rate or a named flat rate, and each major part with its size or model. Small fittings can share one materials line.',
        },
        {
          label: 'Fees on their own lines',
          body: 'Service call, after-hours charge, permit and disposal, each on its own line, and only when they were part of your quote.',
        },
        {
          label: 'Deposit, balance and how to pay you',
          body: 'The deposit already received, the balance due, and the payment methods you accept (Venmo, Cash App, Zelle, PayPal).',
        },
      ],
    },
    workedExample: {
      heading: 'Worked example: a $2,210 water heater replacement with a valve added mid-job',
      intro:
        'Example job: a homeowner calls about water pooling under a 12-year-old gas water heater in the garage. The plumber finds the tank itself leaking, quotes a replacement with a 50-gallon gas heater, and the client pays a $600 deposit so the heater can be picked up from the supply house. On install day the plumber finds the cold-water shutoff valve corroded and seeping. They show the client, quote $140 to replace it, and get a yes by text before doing it. The city permit was quoted as its own line.',
      lines: [
        {
          description: 'Service call and leak diagnosis',
          quantity: '1 visit',
          rate: '$95.00',
          amount: '$95.00',
        },
        {
          description: '50-gallon gas water heater (supplied by plumber)',
          quantity: '1 heater',
          rate: '$1,150.00',
          amount: '$1,150.00',
        },
        {
          description: 'Remove old heater, install new, connect gas and water, test (labor)',
          quantity: '4 hr',
          rate: '$125.00',
          amount: '$500.00',
        },
        {
          description: 'Install kit: expansion tank, flex connectors, vent fittings',
          quantity: '1 kit',
          rate: '$185.00',
          amount: '$185.00',
        },
        {
          description: 'Approved change: replace corroded cold-water shutoff valve',
          quantity: '1 valve',
          rate: '$140.00',
          amount: '$140.00',
        },
        {
          description: 'Water heater permit (city fee)',
          quantity: '1 permit',
          rate: '$80.00',
          amount: '$80.00',
        },
        {
          description: 'Haul away and dispose of old heater',
          quantity: '1 haul-away',
          rate: '$60.00',
          amount: '$60.00',
        },
      ],
      total: '$2,210.00',
      notes:
        'Job total: $2,210.00. Deposit received to buy the water heater: $600.00. Balance due: $1,610.00 by the due date. Shutoff valve replacement approved by text before the work. Manufacturer warranty papers for the new heater left with the client. Pay by Zelle or Venmo (details below).',
      takeaways: [
        'Sample numbers for the format only. Use the parts, hours and prices you agreed with your client, and add a permit line only if you pulled one.',
        'On a free invoice, bill one line at the balance (for example "Water heater replacement per estimate, balance after $600 deposit", $1,610) and keep the full list and math in the notes, because free lines cannot be negative.',
        'Putting the valve on its own "Approved change" line, instead of folding it into labor, shows the client exactly what changed and when they agreed to it.',
      ],
    },
    depositTips: {
      heading: 'Deposit tips for plumbing jobs',
      paragraphs: [
        'Most small repairs, like a clog or a leaking faucet, are paid when the work is done. For bigger jobs such as a water heater, a repipe or sewer line work, many plumbers ask for a deposit that covers the equipment before they order it, and the balance when the job passes inspection or is finished. Some states limit how much a contractor can collect up front, so check your state’s rules.',
        'Write the deposit amount, what it covers, and when the balance is due in the estimate the client approves, and repeat it on the invoice so the math is easy to follow.',
        'With PaidQuick Pro, an estimate can ask for a deposit the client approves from a link; once you confirm the deposit, it carries over to the invoice and the balance is already worked out.',
      ],
    },
    changeOrderTips: {
      heading: 'Change orders: corroded valves, hidden leaks, an extra fixture',
      paragraphs: [
        'Plumbing jobs change once you open things up: a shutoff valve crumbles when you turn it, a drain line behind the wall is cracked, or the client asks you to swap a second faucet while you are there. Before you do the extra work, tell the client what it is and what it costs, and get a yes in writing, even a text.',
        'On the invoice, list it as its own line, for example "Approved change (Dec 9): replace corroded cold-water shutoff valve", instead of raising the labor hours or parts on the original lines.',
        'With PaidQuick Pro you can send a change order from the estimate; the client approves or declines it from a link, and approved changes carry into the invoice.',
      ],
    },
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
    title: 'Electrician Invoice Template: Free PDF, No Signup | PaidQuick',
    h1: 'Free Electrician Invoice Template',
    lead: 'Bill the service call, labor, devices, materials and permit fees on one clear electrical invoice, add how the customer pays you, and download the PDF free. No signup.',
    description:
      'Free electrician invoice template: what to put on it, a worked $1,240 kitchen lighting and outlet job with a deposit, permit and change-order tips, and a free invoice maker. No signup.',
    intro:
      'An electrician invoice should tell the customer which circuits, fixtures, or devices you worked on and what was completed. Put the service address and visit date near the top, then separate the service call, approved labor, fixtures or devices, and materials such as wire, breakers, or boxes. If a permit or inspection was part of the job, list it on its own line.',
    details: [
      'For a repair, describe the reported problem and the work completed in plain language, such as "replaced tripping 20A breaker in kitchen." For an install, name the fixture or device and the room so the customer can match each line to the job.',
      'Include your business name, license number if your state requires it on invoices, the invoice number, issue and due dates, subtotal, applicable tax, and total. Do not list work the customer declined as completed.',
    ],
    lineItems: [
      {
        label: 'Service call: diagnose tripping kitchen GFCI circuit',
        example: '1 visit × $95.00 = $95.00',
      },
      {
        label: 'Install recessed LED lights, kitchen (labor)',
        example: '4 lights × $145.00 = $580.00',
      },
      {
        label: 'Replace countertop outlets with GFCI receptacles (labor)',
        example: '3 outlets × $85.00 = $255.00',
      },
      {
        label: 'Materials: LED wafer lights, GFCI receptacles, wire, boxes, connectors',
        example: '1 lot × $160.00 = $160.00',
      },
      {
        label: 'Electrical permit fee (as charged by the city)',
        example: '1 permit × $150.00 = $150.00',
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
      {
        question: 'Do I have to put my license number on the invoice?',
        answer:
          'Many states require electrical contractors to show a license number on invoices, estimates or advertising, and some do not. Check your state licensing board and add it to your business details if it applies.',
      },
      {
        question: 'Should labor and materials be separate?',
        answer:
          'Yes, when both are part of the job. Separate lines show what the customer paid for and make it easier to answer questions about a device or fixture price.',
      },
      {
        question: 'How do I bill a service call that turns into a bigger job?',
        answer:
          'Keep the service call or diagnostic fee as its own line, then add the approved repair or install below it. If the customer approved the larger job on site, note the date they agreed.',
      },
      {
        question: 'Is the electrician invoice template free?',
        answer:
          'Yes. The invoice maker is free, needs no signup, and downloads a PDF. Open it from this page and it starts with electrician sample lines you can edit or delete. PaidQuick does not add fees; your payment app may have its own.',
      },
    ],
    relatedTrades: ['hvac', 'handyman'],
    whatToInclude: {
      heading: 'What to put on an electrician invoice',
      items: [
        {
          label: 'Your business, license and the customer',
          body: 'Business name, phone or email, your license number where your state requires it, the customer name and the service address.',
        },
        {
          label: 'Invoice number, dates and estimate',
          body: 'An invoice number, the issue date, the date of the work, the due date as a calendar date, and the estimate it follows if you sent one.',
        },
        {
          label: 'Service call or diagnostic',
          body: 'The trip or diagnostic fee on its own line, with the problem the customer reported, such as "kitchen GFCI tripping".',
        },
        {
          label: 'Labor by task and room',
          body: 'One line per task: install 4 recessed lights in the kitchen, replace 3 countertop outlets with GFCI. Quantity times rate shows the math.',
        },
        {
          label: 'Materials and permit',
          body: 'Devices, fixtures, wire and boxes on a materials line, and the permit or inspection fee on its own line at the amount the city charged.',
        },
        {
          label: 'Deposit, balance and how to pay you',
          body: 'Any deposit already paid, the balance due, and the payment methods you accept (Venmo, Cash App, Zelle, PayPal).',
        },
      ],
    },
    workedExample: {
      heading: 'Worked example: a $1,240 kitchen lighting and outlet job',
      intro:
        'Example job: an electrician answers a call about a tripping kitchen circuit, then, with the homeowner’s approval, installs four recessed LED lights and replaces three countertop outlets with GFCI receptacles. A permit was pulled. The homeowner paid a $400 deposit when they approved the estimate.',
      lines: [
        {
          description: 'Service call: diagnose tripping kitchen GFCI circuit',
          quantity: '1 visit',
          rate: '$95.00',
          amount: '$95.00',
        },
        {
          description: 'Install recessed LED lights, kitchen (labor)',
          quantity: '4 lights',
          rate: '$145.00',
          amount: '$580.00',
        },
        {
          description: 'Replace countertop outlets with GFCI receptacles (labor)',
          quantity: '3 outlets',
          rate: '$85.00',
          amount: '$255.00',
        },
        {
          description: 'Materials: LED wafer lights, GFCI receptacles, wire, boxes, connectors',
          quantity: '1 lot',
          rate: '$160.00',
          amount: '$160.00',
        },
        {
          description: 'Electrical permit fee (as charged by the city)',
          quantity: '1 permit',
          rate: '$150.00',
          amount: '$150.00',
        },
      ],
      total: '$1,240.00',
      notes:
        'Job total: $1,240.00. Deposit received with estimate approval: $400.00. Balance due: $840.00 by the due date. Permit and final inspection on file. Pay by Zelle or Venmo (details below).',
      takeaways: [
        'Sample numbers for the format only. Use the scope and prices you agreed with your customer.',
        'On a free invoice, bill one line at the balance (for example "Kitchen lighting and outlets, balance after $400 deposit", $840) and keep the full list and math in the notes, because free lines cannot be negative.',
        'Bill the permit at the amount the city charged, on its own line, so it is not mixed into your labor.',
      ],
    },
    depositTips: {
      heading: 'Deposit tips for electrical jobs',
      paragraphs: [
        'Small repairs and service calls are usually paid when the work is done. A deposit makes sense for installs and upgrades where you buy fixtures, a panel or a car charger before the job, or block a full day: it covers those materials and holds the date.',
        'Write the deposit amount, what it covers and when it is due on the estimate before you order parts. Some states limit how much a contractor can collect up front on home improvement work, so check your state rules.',
        'With PaidQuick Pro, an estimate can ask for a deposit the customer approves from a link; once you confirm the deposit, it carries over to the invoice and the balance is already worked out.',
      ],
    },
    changeOrderTips: {
      heading: 'Change orders: extra devices, code upgrades, surprises in the wall',
      paragraphs: [
        'Electrical scopes change once walls are open: the customer adds two more lights, an old circuit needs to be brought up to code, or the box you planned to use is not there. Before you do the extra work, tell the customer what it is and what it costs, and get a yes in writing, even a text.',
        'On the invoice, list it as its own line, for example "Approved change (Nov 18): add dimmer switch for recessed lights", instead of raising the price of the original lines.',
        'With PaidQuick Pro you can send a change order from the estimate; the customer approves or declines it from a link, and approved changes carry into the invoice.',
      ],
    },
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
    relatedTrades: ['remodeling', 'handyman', 'painting'],
    priceContext:
      'Illustrative sample prices only. Project size, materials, permits, subcontractor rates and location change a quote; use the prices in your signed contract.',
  },
  remodeling: {
    slug: 'remodeling',
    trade: 'Remodeling',
    eyebrow: 'PaidQuick / trade template',
    title: 'Remodeling Invoice Template: Free PDF, No Signup | PaidQuick',
    h1: 'Free Remodeling Invoice Template',
    lead: 'Bill demolition, cabinets, countertops, tile, the client’s allowance selections, subcontracted work and the permit on their own lines, put extra work the client approved on an "Approved change" line, show the deposit and progress payments already paid, and download the PDF free. No signup or account.',
    description:
      'Free remodeling invoice template: what to put on it, a worked $14,270 kitchen remodel example with cabinets by the linear foot, countertop by the square foot, a tile allowance, an approved lighting change, a $4,000 deposit and a $5,000 progress payment, tips on allowances and progress payments, and a free invoice maker. No signup.',
    intro:
      'A remodeling invoice has to show a lot of work in a way the client can check against the contract. Include the project address, the contract or estimate it follows, and the rooms or phases covered. Break the job into demolition, each major trade or material (cabinets, countertops, tile, flooring, fixtures), subcontracted work, permits, allowance selections and approved changes, instead of one big "kitchen remodel" line.',
    details: [
      'If the contract has allowances, show what the client actually picked and what it cost, and note the allowance amount next to it so the difference is easy to see. Name the subcontracted work (plumbing, electrical) on its own lines, because you are the one billing the client for it.',
      'Show the invoice number, issue and due dates, the original contract amount, the approved changes, payments already received and the balance due. On a job paid in stages, say which payment this invoice is, for example "Progress payment 2 of 3: cabinets installed".',
    ],
    lineItems: [
      {
        label: 'Demolition and haul-away: remove old cabinets, countertop and backsplash',
        example: '1 job × $1,150.00 = $1,150.00',
      },
      {
        label: 'Cabinets supplied and installed, base and wall, per approved layout',
        example: '22 linear ft × $310.00 = $6,820.00',
      },
      {
        label: 'Quartz countertop: templated, fabricated and installed, with sink cutout',
        example: '42 sq ft × $85.00 = $3,570.00',
      },
      {
        label: 'Backsplash tile installation (labor and setting materials)',
        example: '30 sq ft × $28.00 = $840.00',
      },
      {
        label: 'Backsplash tile, client’s selection (allowance $450; selection $620)',
        example: '1 selection × $620.00 = $620.00',
      },
      {
        label: 'Plumbing (subcontracted): reconnect sink, faucet, disposal and dishwasher',
        example: '1 job × $480.00 = $480.00',
      },
      {
        label: 'Approved change: under-cabinet LED lights on a new switch',
        example: '3 lights × $180.00 = $540.00',
      },
      { label: 'Building permit (city fee)', example: '1 permit × $250.00 = $250.00' },
    ],
    terms:
      'Remodels are usually paid in stages that the signed contract spells out: a deposit, one or more progress payments tied to milestones, and the balance at completion. Show every payment already received and the balance due. Add your own Venmo, Cash App, PayPal, or Zelle instructions only when you accept that method. Sample amounts are not a quote.',
    faq: [
      {
        question: 'How do I invoice progress payments on a remodel?',
        answer:
          'Send one invoice per milestone in your contract and name it on the invoice, for example "Progress payment 2 of 3: cabinets installed", $5,000. The final invoice lists the whole job and shows the deposit and progress payments already received in the notes, so the balance is easy to check. With PaidQuick Pro, partial payments are tracked on one invoice and the balance updates as you confirm each payment.',
      },
      {
        question: 'How do I show an allowance on a remodeling invoice?',
        answer:
          'Put the client’s selection on its own line at its price and write the allowance next to it, such as "Backsplash tile, client’s selection (allowance $450; selection $620)". If the selection came in under the allowance, bill the lower price and say so in the notes. Free invoice lines cannot be negative, so do not add a credit line.',
      },
      {
        question: 'Should subcontractor work go on my remodeling invoice?',
        answer:
          'Yes, if it is part of your contract with the client. Give it its own line by trade, for example "Plumbing (subcontracted): reconnect sink, faucet, disposal and dishwasher". Your subcontractor bills you; you bill the client.',
      },
      {
        question: 'Do I bill materials at cost or with markup?',
        answer:
          'Bill the way your contract says. On a fixed-price contract, show the agreed price for each part of the job. On a cost-plus contract, show the material cost and your markup or fee as the contract describes them, and keep the supplier receipts in case the client asks.',
      },
      {
        question: 'When should I send the final remodeling invoice?',
        answer:
          'When the work in the contract is finished, usually after a final walkthrough with the client. If a small punch-list item is still open, list it in the notes with the date it will be done, and only hold back money for it if your contract says so.',
      },
      {
        question: 'Is the remodeling invoice template free?',
        answer:
          'Yes. The invoice maker is free, needs no signup, and downloads a PDF. Open it from this page and it starts with remodeling sample lines you can edit or delete. PaidQuick does not add fees; your payment app may have its own.',
      },
    ],
    relatedTrades: ['general-contractor', 'flooring', 'plumbing'],
    whatToInclude: {
      heading: 'What to put on a remodeling invoice',
      items: [
        {
          label: 'Your business and the client',
          body: 'Business name, phone or email, your contractor license number where your state requires it, the client’s name and the project address.',
        },
        {
          label: 'Invoice number, dates and the contract it follows',
          body: 'An invoice number, the issue date, the due date as a calendar date, the contract or estimate number, and which payment this is (deposit, progress payment 2 of 3, final).',
        },
        {
          label: 'The work by phase or trade',
          body: 'Demolition, cabinets, countertops, tile, flooring and fixtures on separate lines, with the unit you priced by (linear feet, square feet, each) so the client can match them to the contract.',
        },
        {
          label: 'Allowances and subcontracted work',
          body: 'Each allowance selection with the allowance amount next to it, and subcontracted plumbing or electrical work on its own named lines.',
        },
        {
          label: 'Approved changes and permits',
          body: 'Each change the client approved on its own dated "Approved change" line, and the permit fee as its own line if you pulled one.',
        },
        {
          label: 'Payments received, balance and how to pay you',
          body: 'The deposit and progress payments already received, the balance due, and the payment methods you accept (Venmo, Cash App, Zelle, PayPal).',
        },
      ],
    },
    workedExample: {
      heading:
        'Worked example: a $14,270 kitchen remodel with a tile allowance and an approved lighting change',
      intro:
        'Example job: a homeowner hires a remodeler to replace the cabinets, countertop and backsplash in a small kitchen. The signed contract sets a $4,000 deposit to order cabinets, a $5,000 progress payment once the cabinets are installed, and the balance at completion. It includes a $450 allowance for backsplash tile; the client picks a tile that costs $620 and approves the difference before it is ordered. Halfway through, the client asks for under-cabinet lights; the remodeler quotes $540 for three LED lights on a new switch and gets a yes in writing before the work. The plumbing reconnect is done by the remodeler’s plumbing subcontractor and the city permit was quoted as its own line.',
      lines: [
        {
          description: 'Demolition and haul-away: remove old cabinets, countertop and backsplash',
          quantity: '1 job',
          rate: '$1,150.00',
          amount: '$1,150.00',
        },
        {
          description: 'Cabinets supplied and installed, base and wall, per approved layout',
          quantity: '22 linear ft',
          rate: '$310.00',
          amount: '$6,820.00',
        },
        {
          description: 'Quartz countertop: templated, fabricated and installed, with sink cutout',
          quantity: '42 sq ft',
          rate: '$85.00',
          amount: '$3,570.00',
        },
        {
          description: 'Backsplash tile installation (labor and setting materials)',
          quantity: '30 sq ft',
          rate: '$28.00',
          amount: '$840.00',
        },
        {
          description: 'Backsplash tile, client’s selection (allowance $450; selection $620)',
          quantity: '1 selection',
          rate: '$620.00',
          amount: '$620.00',
        },
        {
          description: 'Plumbing (subcontracted): reconnect sink, faucet, disposal and dishwasher',
          quantity: '1 job',
          rate: '$480.00',
          amount: '$480.00',
        },
        {
          description: 'Approved change: under-cabinet LED lights on a new switch',
          quantity: '3 lights',
          rate: '$180.00',
          amount: '$540.00',
        },
        {
          description: 'Building permit (city fee)',
          quantity: '1 permit',
          rate: '$250.00',
          amount: '$250.00',
        },
      ],
      total: '$14,270.00',
      notes:
        'Job total: $14,270.00 (original contract $13,560.00 + $170.00 tile over the allowance + $540.00 approved lighting change). Deposit received at signing: $4,000.00. Progress payment received after cabinets were installed: $5,000.00. Balance due: $5,270.00 by the due date. Tile selection and lighting change approved in writing before the work. Pay by Zelle or Venmo (details below).',
      takeaways: [
        'Sample numbers for the format only. Use the scope, units and prices in your signed contract, and add a permit line only if you pulled one.',
        'On a free invoice, bill one line at the balance (for example "Kitchen remodel per contract, balance after $9,000 received", $5,270) and keep the full list and math in the notes, because free lines cannot be negative.',
        'Writing the allowance next to the tile line, and putting the lights on their own "Approved change" line, shows the client exactly why the total moved from the contract price.',
      ],
    },
    depositTips: {
      heading: 'Deposit and progress-payment tips for remodeling jobs',
      paragraphs: [
        'Most remodels are paid in stages: a deposit at signing that covers ordering materials like cabinets, progress payments tied to clear milestones (cabinets installed, rough-in inspection passed), and the balance at completion. Tie each payment to something the client can see is done, not to a date alone. Some states limit how much a contractor can collect up front, so check your state’s rules.',
        'Write the payment schedule into the contract the client signs, and repeat it on every invoice: the contract amount, what has been paid, and what this invoice is for.',
        'With PaidQuick Pro, an estimate can ask for a deposit the client approves from a link, and partial payments are tracked on the invoice; each payment counts once you confirm you received it, and the balance updates.',
      ],
    },
    changeOrderTips: {
      heading: 'Change orders: new requests, hidden damage, upgraded selections',
      paragraphs: [
        'Remodels change once the walls are open and the client sees the room come together: a request for lighting or an extra outlet, rot behind the old sink, or a nicer tile than the allowance covers. Before you do the extra work or order the upgrade, tell the client what it is, what it costs and how it affects the schedule, and get a yes in writing, even a text.',
        'On the invoice, list each change on its own dated line, for example "Approved change (Dec 10): under-cabinet LED lights on a new switch", instead of raising the price of the original lines. Show the original contract amount and the new total so the math is easy to follow.',
        'With PaidQuick Pro you can send a change order from the estimate; the client approves or declines it from a link, and approved changes carry into the invoice.',
      ],
    },
  },
  'tree-service': {
    slug: 'tree-service',
    trade: 'Tree service',
    eyebrow: 'PaidQuick / trade template',
    title: 'Tree Service Invoice Template: Free PDF, No Signup | PaidQuick',
    h1: 'Free Tree Service Invoice Template',
    lead: 'Bill each removal, trim, stump and haul-away on its own line, describe every tree so the customer can check it, and download the PDF free. No signup or account.',
    description:
      'Free tree service invoice template: what to put on it, a worked $1,700 removal, trim and stump grinding example with a deposit, storm-work and extra-work tips, and a free invoice maker. No signup.',
    intro:
      'A tree service invoice should identify each tree or area you worked on and what you did. Note the property address and job date, then list trimming, removal, stump grinding, and debris haul-away separately. Describing the tree (for example "oak, back yard, about 40 ft") helps the customer confirm the work without a phone call.',
    details: [
      'If equipment such as a bucket truck or crane was needed, show it as its own line only when it was part of the agreed price. Note storm or emergency work, and any permit the city required, so the record makes sense later.',
      'Include your business name and contact details, invoice number, issue and due dates, subtotal, applicable tax, and total. Mention insurance or certification only if it is accurate and current.',
    ],
    lineItems: [
      {
        label: 'Remove dead pine, front yard (about 45 ft, near house, taken down in sections)',
        example: '1 tree × $950.00 = $950.00',
      },
      {
        label: 'Grind pine stump 6 in below grade, chips left in the hole',
        example: '1 stump × $175.00 = $175.00',
      },
      {
        label: 'Trim live oak over roof: clear limbs 10 ft from roof, remove deadwood',
        example: '1 tree × $425.00 = $425.00',
      },
      {
        label: 'Haul away logs and brush, rake and blow cleanup',
        example: '1 load × $150.00 = $150.00',
      },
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
      {
        question: 'How do I invoice stump grinding?',
        answer:
          'Put each stump on its own line with how deep you ground it and what happened to the chips, for example "Grind stump 6 in below grade, chips left in the hole". If the customer wants the chips hauled away or the hole filled with topsoil, that is a separate line.',
      },
      {
        question: 'How do I bill storm or emergency tree work?',
        answer:
          'Note the date, that it was emergency or after-hours work, and what you did (for example "remove fallen oak limb from roof"). If your emergency rate is higher, the customer should have agreed to it before you started; write that in the notes.',
      },
      {
        question: 'Should I put permits or a crane on the invoice?',
        answer:
          'Yes, when they were part of the agreed price. A city removal permit, a crane or a bucket truck each go on their own line, so the customer can see the cost was not just labor.',
      },
      {
        question: 'Is the tree service invoice template free?',
        answer:
          'Yes. The invoice maker is free, needs no signup, and downloads a PDF. Open it from this page and it starts with tree service sample lines you can edit or delete. PaidQuick does not add fees; your payment app may have its own.',
      },
    ],
    relatedTrades: ['landscaping', 'lawn-care'],
    whatToInclude: {
      heading: 'What to put on a tree service invoice',
      items: [
        {
          label: 'Your business and the customer',
          body: 'Business name, phone or email, the customer name and the property address. Add your license or arborist certification only if it is current and your state or the job calls for it.',
        },
        {
          label: 'Invoice number, dates and estimate',
          body: 'An invoice number, the job date, the due date as a calendar date, and the estimate it follows if you sent one.',
        },
        {
          label: 'Each tree, described',
          body: 'Species, location and rough height, such as "dead pine, front yard, about 45 ft", plus what you did: removal, crown thinning, deadwood, clearance from the roof.',
        },
        {
          label: 'Stumps, cleanup and haul-away',
          body: 'Stump grinding per stump with the depth, and log, brush and chip removal on their own lines, so the customer sees what was included.',
        },
        {
          label: 'Equipment, permits and storm work',
          body: 'A crane, bucket truck or city permit on its own line when it was part of the price, and the date and rate for any emergency work.',
        },
        {
          label: 'Deposit, balance and how to pay you',
          body: 'Any deposit already paid, the balance due, and the payment methods you accept (Venmo, Cash App, Zelle, PayPal).',
        },
      ],
    },
    workedExample: {
      heading: 'Worked example: a $1,700 removal, trim and stump job',
      intro:
        'Example job: a tree service removes a dead pine near the house in sections, grinds its stump, trims a live oak away from the roof, and hauls everything away. The homeowner paid a $400 deposit to book the date.',
      lines: [
        {
          description:
            'Remove dead pine, front yard (about 45 ft, near house, taken down in sections)',
          quantity: '1 tree',
          rate: '$950.00',
          amount: '$950.00',
        },
        {
          description: 'Grind pine stump 6 in below grade, chips left in the hole',
          quantity: '1 stump',
          rate: '$175.00',
          amount: '$175.00',
        },
        {
          description: 'Trim live oak over roof: clear limbs 10 ft from roof, remove deadwood',
          quantity: '1 tree',
          rate: '$425.00',
          amount: '$425.00',
        },
        {
          description: 'Haul away logs and brush, rake and blow cleanup',
          quantity: '1 load',
          rate: '$150.00',
          amount: '$150.00',
        },
      ],
      total: '$1,700.00',
      notes:
        'Job total: $1,700.00. Deposit received to book the date: $400.00. Balance due: $1,300.00 by the due date. Chips from the stump left in the hole as agreed. Pay by Zelle or Venmo (details below).',
      takeaways: [
        'Sample numbers for the format only. Use the trees, scope and prices you agreed with your customer.',
        'On a free invoice, bill one line at the balance (for example "Pine removal, oak trim and stump, balance after $400 deposit", $1,300) and keep the tree list and the full math in the notes, because free lines cannot be negative.',
        'Describing each tree by species, spot and height lets the customer match the invoice to the yard without calling you.',
      ],
    },
    depositTips: {
      heading: 'Deposit tips for tree jobs',
      paragraphs: [
        'Small trims are usually paid when the job is done. A deposit makes sense for big removals, crane jobs or several days of work, where you book a crew, rent equipment or pull a permit before the first cut: it holds the date and covers those costs.',
        'Write the deposit amount, what it covers, and what happens if weather moves the date when the customer approves the estimate. For storm cleanup, agree the price or the rate before you start, even by text.',
        'With PaidQuick Pro, an estimate can ask for a deposit the customer approves from a link; once you confirm the deposit, it carries over to the invoice and the balance is already worked out.',
      ],
    },
    changeOrderTips: {
      heading: 'Extra work: another tree, more cleanup, stump hauling on the day',
      paragraphs: [
        'Tree jobs grow once the crew is there: the customer asks you to take down a second tree, wants the chips hauled away instead of left, or you find a limb hanging over the neighbor’s fence. Before you do the extra work, tell the customer what it is and what it costs, and get a yes in writing, even a text.',
        'On the invoice, list it as its own line, for example "Approved extra (Nov 19): remove small dead maple, side yard", instead of raising the price of the original lines.',
        'With PaidQuick Pro you can send a change order from the estimate; the customer approves or declines it from a link, and approved changes carry into the invoice.',
      ],
    },
  },
  flooring: {
    slug: 'flooring',
    trade: 'Flooring',
    eyebrow: 'PaidQuick / trade template',
    title: 'Flooring Invoice Template: Free PDF, No Signup | PaidQuick',
    h1: 'Free Flooring Invoice Template',
    lead: 'Bill removal, subfloor prep, flooring material, install labor and trim by the square foot on separate lines, show the deposit already paid, and download the PDF free. No signup or account.',
    description:
      'Free flooring invoice template: what to put on it, a worked $5,000 LVP install example by the square foot with waste, a $1,500 deposit and an approved subfloor change, deposit and change-order tips, and a free invoice maker. No signup.',
    intro:
      'A flooring invoice is clearest when it is built on square footage. Name the rooms and the flooring type, then list removal of the old floor, subfloor prep, the flooring material, installation labor per square foot, and trim or transitions on separate lines. Customers can check the math when the area and rate are both shown.',
    details: [
      'Say who supplied the flooring. If the customer bought the material, bill only your labor and supplies; if you supplied it, list the product, the square footage ordered (including the waste allowance), and the rate. Note furniture moving or disposal fees only if they were part of the estimate.',
      'Include the invoice number, issue and due dates, subtotal, applicable tax, deposit received, and balance due. Keep the square footage consistent with your estimate or explain any difference.',
    ],
    lineItems: [
      {
        label: 'Remove and haul away old carpet and pad',
        example: '600 sq ft × $1.00 = $600.00',
      },
      {
        label: 'Subfloor prep: clean, patch and level low spots',
        example: '1 job × $300.00 = $300.00',
      },
      {
        label: 'LVP flooring, contractor-supplied (600 sq ft + 10% waste)',
        example: '660 sq ft × $3.00 = $1,980.00',
      },
      {
        label: 'Install LVP floating floor with underlayment',
        example: '600 sq ft × $2.50 = $1,500.00',
      },
      {
        label: 'Quarter round trim, installed',
        example: '200 ft × $2.00 = $400.00',
      },
      {
        label: 'Approved change: replace water-damaged subfloor (3/4 in plywood)',
        example: '2 sheets × $110.00 = $220.00',
      },
    ],
    terms:
      'Match the deposit and final payment terms in your estimate, and show any deposit already received. State when the balance is due. Add your own Venmo, Cash App, PayPal, or Zelle instructions only when you accept that method. Sample amounts are not a quote.',
    faq: [
      {
        question: 'Should a flooring invoice show square footage?',
        answer:
          'Yes. Showing the square footage and the rate per square foot lets the customer verify the total quickly. Use the same square footage as your estimate, or explain the difference in the notes.',
      },
      {
        question: 'How do I show the waste allowance on a flooring invoice?',
        answer:
          'Bill installation labor on the measured area and the material on the amount you ordered, and say so in the description, for example "LVP flooring (600 sq ft + 10% waste)", 660 sq ft. That way the customer sees why the material quantity is higher than the room size.',
      },
      {
        question: 'What if the customer supplied the flooring?',
        answer:
          'Note that the customer supplied the material and bill only your installation labor, prep, trim, and any supplies you provided, such as underlayment or adhesive.',
      },
      {
        question: 'How do I bill subfloor damage found after the old floor comes up?',
        answer:
          'Show the customer the damage (photos help), agree on the price before you fix it, and get a yes in writing, even a text. Then bill it on its own line, such as "Approved change: replace water-damaged subfloor, 2 sheets × $110", instead of raising the install price.',
      },
      {
        question: 'Should I charge for moving furniture or appliances?',
        answer:
          'Only if it was in your estimate or the customer agreed to it before the job. If you charge for it, give it its own line so it is not hidden inside the install rate.',
      },
      {
        question: 'Is the flooring invoice template free?',
        answer:
          'Yes. The invoice maker is free, needs no signup, and downloads a PDF. Open it from this page and it starts with flooring sample lines you can edit or delete. PaidQuick does not add fees; your payment app may have its own.',
      },
    ],
    relatedTrades: ['painting', 'general-contractor', 'handyman'],
    whatToInclude: {
      heading: 'What to put on a flooring invoice',
      items: [
        {
          label: 'Your business and the customer',
          body: 'Business name, phone or email, your license number where your state requires it, the customer’s name and the job address.',
        },
        {
          label: 'Invoice number, dates and estimate',
          body: 'An invoice number, the date the floor was installed, the due date as a calendar date, and the estimate it follows.',
        },
        {
          label: 'Rooms, flooring type and square footage',
          body: 'Which rooms you did, the product (LVP, laminate, hardwood, tile) and the measured square footage, so the customer can match it to the estimate.',
        },
        {
          label: 'Removal, prep and install on separate lines',
          body: 'Tear-out and haul-away, subfloor prep or leveling, and install labor per square foot each get their own line instead of one lump sum.',
        },
        {
          label: 'Material, waste and trim',
          body: 'Who supplied the flooring, the square footage ordered including the waste allowance, plus quarter round, baseboard and transition strips.',
        },
        {
          label: 'Deposit, balance and how to pay you',
          body: 'The deposit already received, the balance due, and the payment methods you accept (Venmo, Cash App, Zelle, PayPal).',
        },
      ],
    },
    workedExample: {
      heading: 'Worked example: a $5,000 LVP install with a subfloor change',
      intro:
        'Example job: a flooring installer replaces carpet with luxury vinyl plank (LVP) in a living room, hallway and two bedrooms, 600 sq ft measured. The installer supplies the flooring and orders 10% extra for cuts and waste. When the carpet comes up, two sheets of subfloor near the bathroom are water-damaged; the customer approves the repair by text before it is done. The customer paid a $1,500 deposit so the material could be ordered.',
      lines: [
        {
          description: 'Remove and haul away old carpet and pad',
          quantity: '600 sq ft',
          rate: '$1.00',
          amount: '$600.00',
        },
        {
          description: 'Subfloor prep: clean, patch and level low spots',
          quantity: '1 job',
          rate: '$300.00',
          amount: '$300.00',
        },
        {
          description: 'LVP flooring, contractor-supplied (600 sq ft + 10% waste)',
          quantity: '660 sq ft',
          rate: '$3.00',
          amount: '$1,980.00',
        },
        {
          description: 'Install LVP floating floor with underlayment',
          quantity: '600 sq ft',
          rate: '$2.50',
          amount: '$1,500.00',
        },
        {
          description: 'Quarter round trim, installed',
          quantity: '200 ft',
          rate: '$2.00',
          amount: '$400.00',
        },
        {
          description: 'Approved change: replace water-damaged subfloor (3/4 in plywood)',
          quantity: '2 sheets',
          rate: '$110.00',
          amount: '$220.00',
        },
      ],
      total: '$5,000.00',
      notes:
        'Job total: $5,000.00. Deposit received for materials: $1,500.00. Balance due: $3,500.00 by the due date. Subfloor repair approved by text before the work. Leftover planks left with the customer for future repairs. Pay by Zelle or Venmo (details below).',
      takeaways: [
        'Sample numbers for the format only. Use the square footage, product and prices you agreed with your customer.',
        'On a free invoice, bill one line at the balance (for example "LVP install per estimate, balance after $1,500 deposit", $3,500) and keep the full list and math in the notes, because free lines cannot be negative.',
        'Showing the measured area for labor and the ordered area (with waste) for material answers the question customers ask most: "why is the material more square feet than my rooms?"',
      ],
    },
    depositTips: {
      heading: 'Deposit tips for flooring jobs',
      paragraphs: [
        'When you supply the flooring, you usually pay for it before install day, so many installers ask for a deposit that covers the material when the customer signs, and the balance when the floor is done. When the customer buys the flooring, a smaller deposit or none at all is common. Some states limit how much a contractor can collect up front, so check your state’s rules.',
        'Write the deposit amount, what it covers, and when the balance is due in the estimate the customer approves, and repeat it on the invoice so the math is easy to follow.',
        'With PaidQuick Pro, an estimate can ask for a deposit the customer approves from a link; once you confirm the deposit, it carries over to the invoice and the balance is already worked out.',
      ],
    },
    changeOrderTips: {
      heading: 'Change orders: subfloor damage, extra leveling, added rooms',
      paragraphs: [
        'You often cannot see the subfloor until the old floor is up: soft or water-damaged spots, low areas that need more leveler, or a second layer of old flooring. Put a per-sheet or per-bag price for the likely ones in your estimate, and before you do the extra work, tell the customer what it is and what it costs, and get a yes in writing, even a text.',
        'On the invoice, list it as its own line, for example "Approved change (Dec 2): replace water-damaged subfloor, 2 sheets", instead of raising the price of the original lines. Do the same if the customer adds a closet or another room.',
        'With PaidQuick Pro you can send a change order from the estimate; the customer approves or declines it from a link, and approved changes carry into the invoice.',
      ],
    },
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
    title: 'Pest Control Invoice Template: Free PDF, No Signup | PaidQuick',
    h1: 'Free Pest Control Invoice Template',
    lead: 'Bill treatments, inspections and recurring service plans on one clear invoice, add the next visit and how the customer pays you, and download the PDF free. No signup.',
    description:
      'Free pest control invoice template: what to put on it (areas treated, products, re-treatment window, next visit), a worked $310 first-visit example, recurring-plan tips, and a free invoice maker.',
    intro:
      'A pest control invoice should say what was treated and when. List the service address, treatment date, and the type of service, such as a quarterly general pest treatment, termite inspection, or rodent exclusion. For recurring plans, state the service period the invoice covers.',
    details: [
      'Separate the initial treatment from follow-up visits and any one-time add-ons. If you note the areas treated, keep it simple and accurate, such as "interior baseboards, exterior perimeter, garage."',
      'Include your business name, any license number your state requires, invoice number, issue and due dates, subtotal, applicable tax, and total.',
    ],
    lineItems: [
      {
        label: 'Initial general pest treatment, interior and exterior perimeter (ants, roaches)',
        example: '1 service × $175.00 = $175.00',
      },
      {
        label: 'Gel bait in kitchen and bathrooms (crack and crevice)',
        example: '1 treatment × $60.00 = $60.00',
      },
      { label: 'Rodent snap traps placed in garage', example: '4 traps × $12.50 = $50.00' },
      { label: 'Wasp nest removal, front eave', example: '1 nest × $25.00 = $25.00' },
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
      {
        question: 'Do I list the products I applied on the invoice?',
        answer:
          'Many pest control businesses list the products used (and their registration numbers) on the service report or the invoice, and some states require it on the service record. Check your state’s rules; if you keep a separate service report, note on the invoice that it was provided.',
      },
      {
        question: 'How do I show a re-treatment guarantee?',
        answer:
          'Write it in the notes exactly as your service agreement says, for example "Free re-treatment if ants return within 30 days of service." Do not promise more on the invoice than the agreement covers.',
      },
      {
        question: 'Should I add the next service date?',
        answer:
          'Yes, for plans. A line in the notes such as "Next quarterly visit: week of Feb 22" tells the customer what they are paying for and cuts down on scheduling calls.',
      },
      {
        question: 'Is the pest control invoice template free?',
        answer:
          'Yes. The invoice maker is free, needs no signup, and downloads a PDF. Open it from this page and it starts with pest control sample lines you can edit or delete. PaidQuick does not add fees; your payment app may have its own.',
      },
    ],
    relatedTrades: ['lawn-care', 'cleaning'],
    whatToInclude: {
      heading: 'What to put on a pest control invoice',
      items: [
        {
          label: 'Your business, license and the customer',
          body: 'Business name, phone or email, the license or applicator number your state requires, the customer name and the service address.',
        },
        {
          label: 'Invoice number, dates and plan',
          body: 'An invoice number, the service date, the due date, and for plans the plan name and the period the invoice covers.',
        },
        {
          label: 'Target pest and areas treated',
          body: 'What you treated for (ants, roaches, rodents, termites) and where: interior baseboards, kitchen, garage, exterior perimeter.',
        },
        {
          label: 'Treatments and add-ons on their own lines',
          body: 'The main treatment, bait or traps, nest removal and other add-ons each on a line, so the customer sees why the total is above the base price.',
        },
        {
          label: 'Products, guarantee and next visit',
          body: 'Products used if your state or your practice calls for it, the re-treatment window from your agreement, and the next scheduled visit.',
        },
        {
          label: 'Payment and how to pay you',
          body: 'The total or balance due and the payment methods you accept (Venmo, Cash App, Zelle, PayPal).',
        },
      ],
    },
    workedExample: {
      heading: 'Worked example: a $310 first visit',
      intro:
        'Example job: a pest control business does the first visit for a homeowner with ants and roaches in a 1,800 sq ft house: a general interior and perimeter treatment, gel bait in the kitchen and bathrooms, traps in the garage, and a wasp nest removed from the front eave.',
      lines: [
        {
          description:
            'Initial general pest treatment, interior and exterior perimeter (ants, roaches)',
          quantity: '1',
          rate: '$175.00',
          amount: '$175.00',
        },
        {
          description: 'Gel bait in kitchen and bathrooms (crack and crevice)',
          quantity: '1',
          rate: '$60.00',
          amount: '$60.00',
        },
        {
          description: 'Rodent snap traps placed in garage',
          quantity: '4 traps',
          rate: '$12.50',
          amount: '$50.00',
        },
        {
          description: 'Wasp nest removal, front eave',
          quantity: '1',
          rate: '$25.00',
          amount: '$25.00',
        },
      ],
      total: '$310.00',
      notes:
        'Service Nov 20. Products applied are listed on the service report left with the customer. Free re-treatment if ants or roaches return within 30 days, per the service agreement. Next quarterly visit: week of Feb 22. Total due: $310.00 on receipt. Pay by Zelle or Cash App (details below).',
      takeaways: [
        'Sample numbers for the format only. Use the treatments and prices you agreed with your customer.',
        'Putting the re-treatment window and the next visit in the notes answers the two questions customers call about most.',
        'Rules on what a pest control service record must show vary by state; check yours and keep the invoice consistent with your service report.',
      ],
    },
    depositTips: {
      heading: 'Payment tips for pest control plans',
      paragraphs: [
        'General pest service is usually paid at each visit or per billing period, so deposits are rare. They make sense for larger one-time jobs, such as termite treatment, rodent exclusion or wildlife work, where you buy materials and block several hours.',
        'For plans, write the plan price, how often you visit, and when each invoice is due when the customer signs up, and repeat the same layout on every invoice.',
        'With PaidQuick Pro, recurring invoices can go out on a schedule, and an estimate for a bigger job can ask for a deposit the customer approves from a link.',
      ],
    },
    changeOrderTips: {
      heading: 'Extra work: new pests, added areas, extra visits',
      paragraphs: [
        'Visits change at the door: the customer mentions mice in the attic, wants the shed treated too, or asks for an extra visit before the next quarterly one. Before you do the extra work, tell the customer what it is and what it costs, and get a yes in writing, even a text.',
        'On the invoice, list it as its own line, for example "Approved extra (Nov 20): attic inspection and 2 bait stations", instead of raising the price of the plan line.',
        'With PaidQuick Pro you can send a change order from the estimate; the customer approves or declines it from a link, and approved changes carry into the invoice.',
      ],
    },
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
    title: 'Fence Invoice Template: Free PDF, No Signup | PaidQuick',
    h1: 'Free Fence Invoice Template',
    lead: 'Bill fence installs and repairs by the linear foot, put gates and old-fence removal on their own lines, show the deposit already paid, and download the PDF free. No signup or account.',
    description:
      'Free fence invoice template: what to put on it, a worked $5,220 wood privacy fence example by the linear foot with old-fence removal, a gate added mid-job and a $1,500 deposit, deposit and change-order tips, and a free invoice maker. No signup.',
    intro:
      'A fence invoice is easiest to check when it uses linear feet. Name the property and fence type, then list installation by the foot, gates, removal of the old fence, and any extras on separate lines. Note the fence height and material, such as "6 ft wood privacy" or "4 ft aluminum."',
    details: [
      'Say who supplied the materials and how the posts were set (for example in concrete). If a permit or HOA approval was part of the job, list the permit fee separately. For repairs, describe the section repaired and the number of posts or panels replaced.',
      'Include the invoice number, issue and due dates, deposit received, subtotal, applicable tax, and balance due. Keep the linear footage consistent with your estimate or explain any difference.',
    ],
    lineItems: [
      {
        label: 'Remove and haul away old chain-link fence',
        example: '120 linear ft × $5.00 = $600.00',
      },
      {
        label: '6 ft wood privacy fence, installed (posts set in concrete)',
        example: '120 linear ft × $35.00 = $4,200.00',
      },
      {
        label: 'Approved change: 4 ft walk gate with hinges and latch',
        example: '1 gate × $420.00 = $420.00',
      },
    ],
    terms:
      'Fence jobs often take a deposit before materials are ordered. Show the deposit already received and the balance due at completion. Add your own Venmo, Cash App, PayPal, or Zelle instructions only when you accept that method. Sample amounts are not a quote.',
    faq: [
      {
        question: 'Should a fence invoice show linear feet?',
        answer:
          'Yes. Linear feet times the rate is how most fence prices are built, so showing both lets the client check the total. Use the same footage as your estimate, or explain the difference in the notes.',
      },
      {
        question: 'Do gates go on separate lines?',
        answer:
          'Yes. Gates take their own hardware and usually cost more than a fence section of the same width, so give each gate (walk gate, double drive gate) its own line to keep the total easy to follow.',
      },
      {
        question: 'Should I split fence materials and labor?',
        answer:
          'Either works if it matches your estimate. An installed price per linear foot is simplest to read; separate material and labor lines help when the client supplied some of the materials or asks what the wood itself costs.',
      },
      {
        question: 'How do I bill a gate or extra work the client asks for mid-job?',
        answer:
          'Tell the client what it is and what it costs before you build it, and get a yes in writing, even a text. Then bill it on its own line, such as "Approved change: 4 ft walk gate, 1 × $420", instead of raising the price per foot.',
      },
      {
        question: 'How do I invoice a fence repair?',
        answer:
          'Describe the section you repaired and list what you replaced with a quantity and rate on each line, for example the number of posts reset or replaced, the panels or pickets, and any haul-away. Add a trip or minimum charge only if it was in your quote.',
      },
      {
        question: 'Is the fence invoice template free?',
        answer:
          'Yes. The invoice maker is free, needs no signup, and downloads a PDF. Open it from this page and it starts with fence sample lines you can edit or delete. PaidQuick does not add fees; your payment app may have its own.',
      },
    ],
    relatedTrades: ['landscaping', 'general-contractor', 'handyman'],
    whatToInclude: {
      heading: 'What to put on a fence invoice',
      items: [
        {
          label: 'Your business and the client',
          body: 'Business name, phone or email, your license number where your state requires it, the client’s name and the job address.',
        },
        {
          label: 'Invoice number, dates and estimate',
          body: 'An invoice number, the date the fence was finished, the due date as a calendar date, and the estimate it follows.',
        },
        {
          label: 'Fence type, height and length',
          body: 'The material and style (wood privacy, aluminum, vinyl, chain-link), the height, and the linear feet installed, so the client can match it to the estimate.',
        },
        {
          label: 'Gates, removal and extras on separate lines',
          body: 'Each gate, tear-out and haul-away of the old fence, and extras like added posts each get their own line instead of one lump sum.',
        },
        {
          label: 'Permit, HOA and fence line notes',
          body: 'The permit fee if you pulled one, and a short note of any HOA approval and where the client confirmed the fence line should go.',
        },
        {
          label: 'Deposit, balance and how to pay you',
          body: 'The deposit already received, the balance due, and the payment methods you accept (Venmo, Cash App, Zelle, PayPal).',
        },
      ],
    },
    workedExample: {
      heading: 'Worked example: a $5,220 privacy fence with a gate added mid-job',
      intro:
        'Example job: a fence installer replaces 120 linear feet of old chain-link with a 6 ft wood privacy fence, posts set in concrete. The client paid a $1,500 deposit so the materials could be ordered. Halfway through, the client asks, "While you’re out here, can you add a gate?" The installer quotes $420 for a 4 ft walk gate and gets a yes by text before building it.',
      lines: [
        {
          description: 'Remove and haul away old chain-link fence',
          quantity: '120 linear ft',
          rate: '$5.00',
          amount: '$600.00',
        },
        {
          description: '6 ft wood privacy fence, installed (posts set in concrete)',
          quantity: '120 linear ft',
          rate: '$35.00',
          amount: '$4,200.00',
        },
        {
          description: 'Approved change: 4 ft walk gate with hinges and latch',
          quantity: '1 gate',
          rate: '$420.00',
          amount: '$420.00',
        },
      ],
      total: '$5,220.00',
      notes:
        'Job total: $5,220.00. Deposit received for materials: $1,500.00. Balance due: $3,720.00 by the due date. Walk gate added at the client’s request, approved by text before the work. Pay by Zelle or Venmo (details below).',
      takeaways: [
        'Sample numbers for the format only. Use the footage, materials and prices you agreed with your client.',
        'On a free invoice, bill one line at the balance (for example "Privacy fence per estimate, balance after $1,500 deposit", $3,720) and keep the full list and math in the notes, because free lines cannot be negative.',
        'Putting the added gate on its own "Approved change" line, instead of raising the price per foot, shows the client exactly what changed and when they agreed to it.',
      ],
    },
    depositTips: {
      heading: 'Deposit tips for fence jobs',
      paragraphs: [
        'Posts, rails, pickets, concrete and gate hardware are usually bought before install day, so many installers ask for a deposit that covers materials when the client signs, and the balance when the fence is done. Some states limit how much a contractor can collect up front, so check your state’s rules.',
        'Write the deposit amount, what it covers, and when the balance is due in the estimate the client approves, and repeat it on the invoice so the math is easy to follow.',
        'With PaidQuick Pro, an estimate can ask for a deposit the client approves from a link; once you confirm the deposit, it carries over to the invoice and the balance is already worked out.',
      ],
    },
    changeOrderTips: {
      heading: 'Change orders: added gates, extra footage, rock in the post holes',
      paragraphs: [
        'Fence jobs change on site: the client wants a gate added, the line gets longer to reach the house, or the crew hits rock or roots where a post goes. Put a price for the likely extras in your estimate (per gate, per extra linear foot, per hard-digging post hole), and before you do the extra work, tell the client what it is and what it costs, and get a yes in writing, even a text.',
        'On the invoice, list it as its own line, for example "Approved change (Dec 4): 4 ft walk gate with hinges and latch", instead of raising the price of the original lines.',
        'With PaidQuick Pro you can send a change order from the estimate; the client approves or declines it from a link, and approved changes carry into the invoice.',
      ],
    },
  },
  drywall: {
    slug: 'drywall',
    trade: 'Drywall',
    eyebrow: 'PaidQuick / trade template',
    title: 'Drywall Invoice Template: Free PDF, No Signup | PaidQuick',
    h1: 'Free Drywall Invoice Template',
    lead: 'Bill drywall hanging and finishing by the square foot, put texture, patches and haul-away on their own lines, show the deposit already paid, and download the PDF free. No signup or account.',
    description:
      'Free drywall invoice template: what to put on it, a worked $3,202 garage hang-and-finish example by the square foot with Level 4 finish, ceiling texture, an approved patch and a $900 deposit, deposit and change-order tips, and a free invoice maker. No signup.',
    intro:
      'A drywall invoice should show the area and the level of finish. Name the rooms, then list hanging, taping and finishing, texture, and patch repairs on separate lines. For new work, square footage or sheet count makes the total easy to check; for repairs, describe each patch and its size.',
    details: [
      'Say whether priming or painting is included or left for another trade. If you removed damaged drywall, list demolition and disposal separately when they were part of the estimate.',
      'Include the invoice number, issue and due dates, deposit received, subtotal, applicable tax, and balance due. Keep the square footage consistent with your estimate or explain any difference.',
    ],
    lineItems: [
      {
        label: 'Hang 5/8 in drywall, garage walls and ceiling (board and labor)',
        example: '960 sq ft × $1.60 = $1,536.00',
      },
      {
        label: 'Tape, mud and finish to Level 4 (smooth, ready for paint)',
        example: '960 sq ft × $1.10 = $1,056.00',
      },
      { label: 'Knockdown texture, ceiling', example: '440 sq ft × $0.75 = $330.00' },
      {
        label: 'Approved change: cut out and patch water-damaged wall section',
        example: '1 patch × $185.00 = $185.00',
      },
      { label: 'Jobsite cleanup and scrap haul-away', example: '1 load × $95.00 = $95.00' },
    ],
    terms:
      'Drywall jobs often take a deposit before board and mud are delivered. Show the deposit already received and the balance due at completion. Add your own Venmo, Cash App, PayPal, or Zelle instructions only when you accept that method. Sample amounts are not a quote.',
    faq: [
      {
        question: 'Should I bill drywall by the square foot or by the sheet?',
        answer:
          'Either works if it matches your estimate. Square feet of board hung is common for new work because the client can check it against the room sizes; sheet count works too, as long as you say the sheet size (for example 4 x 12 ft). Use the same unit on the estimate and the invoice.',
      },
      {
        question: 'Should hanging and finishing be separate lines?',
        answer:
          'Yes, when you price them separately. Hanging, taping and finishing, and texture are different steps, often done on different days, so separate lines show what each costs and make a partial invoice easy if the job is billed in stages.',
      },
      {
        question: 'Should I write the level of finish on the invoice?',
        answer:
          'Yes. Writing "Level 4, smooth, ready for paint" or "Level 5 skim coat" on the finishing line tells the client exactly what they paid for and heads off questions when the painter shows up. Use the same finish level as your estimate.',
      },
      {
        question: 'How do I invoice drywall repairs?',
        answer:
          'List each repair with its location and rough size, such as "ceiling patch, hallway, about 2 x 2 ft," and its price. If you also matched the texture or primed the patch, say so on the line. Add a trip or minimum charge only if it was in your quote.',
      },
      {
        question: 'Should painting be on a drywall invoice?',
        answer:
          'Only if you did the painting. Otherwise, add a note that the walls are finished and ready for paint, so the client knows painting is a separate job.',
      },
      {
        question: 'Is the drywall invoice template free?',
        answer:
          'Yes. The invoice maker is free, needs no signup, and downloads a PDF. Open it from this page and it starts with drywall sample lines you can edit or delete. PaidQuick does not add fees; your payment app may have its own.',
      },
    ],
    relatedTrades: ['painting', 'general-contractor', 'handyman'],
    whatToInclude: {
      heading: 'What to put on a drywall invoice',
      items: [
        {
          label: 'Your business and the client',
          body: 'Business name, phone or email, your license number where your state requires it, the client’s name and the job address.',
        },
        {
          label: 'Invoice number, dates and estimate',
          body: 'An invoice number, the date the work was finished, the due date as a calendar date, and the estimate it follows.',
        },
        {
          label: 'Rooms, board and square feet',
          body: 'Which rooms or areas you worked in, the board type and thickness (for example 1/2 in, 5/8 in, moisture-resistant), and the square feet or sheets hung.',
        },
        {
          label: 'Finish level and texture',
          body: 'The level of finish (for example Level 4, ready for paint) and any texture, such as knockdown or orange peel, each on its own line.',
        },
        {
          label: 'Patches, tear-out and haul-away on separate lines',
          body: 'Each repair with its location and size, removal of damaged drywall, and cleanup or haul-away, instead of one lump sum.',
        },
        {
          label: 'Deposit, balance and how to pay you',
          body: 'The deposit already received, the balance due, and the payment methods you accept (Venmo, Cash App, Zelle, PayPal).',
        },
      ],
    },
    workedExample: {
      heading: 'Worked example: a $3,202 garage hang and finish with a patch added mid-job',
      intro:
        'Example job: a drywall contractor hangs and finishes an attached two-car garage, 960 square feet of 5/8 in board on the walls and ceiling, finished to Level 4 so the client’s painter can start right away, with knockdown texture on the 440 sq ft ceiling. The client paid a $900 deposit so the board and mud could be delivered. While hanging, the crew finds a water-stained, soft wall section behind the water heater. The contractor shows the client, quotes $185 to cut it out and patch it, and gets a yes by text before doing it.',
      lines: [
        {
          description: 'Hang 5/8 in drywall, garage walls and ceiling (board and labor)',
          quantity: '960 sq ft',
          rate: '$1.60',
          amount: '$1,536.00',
        },
        {
          description: 'Tape, mud and finish to Level 4 (smooth, ready for paint)',
          quantity: '960 sq ft',
          rate: '$1.10',
          amount: '$1,056.00',
        },
        {
          description: 'Knockdown texture, ceiling',
          quantity: '440 sq ft',
          rate: '$0.75',
          amount: '$330.00',
        },
        {
          description: 'Approved change: cut out and patch water-damaged wall section',
          quantity: '1 patch',
          rate: '$185.00',
          amount: '$185.00',
        },
        {
          description: 'Jobsite cleanup and scrap haul-away',
          quantity: '1 load',
          rate: '$95.00',
          amount: '$95.00',
        },
      ],
      total: '$3,202.00',
      notes:
        'Job total: $3,202.00. Deposit received for materials: $900.00. Balance due: $2,302.00 by the due date. Walls finished to Level 4, ready for paint; painting not included. Wall patch behind the water heater approved by text before the work. Pay by Zelle or Venmo (details below).',
      takeaways: [
        'Sample numbers for the format only. Use the square footage, finish level and prices you agreed with your client.',
        'On a free invoice, bill one line at the balance (for example "Garage drywall per estimate, balance after $900 deposit", $2,302) and keep the full list and math in the notes, because free lines cannot be negative.',
        'Putting the patch on its own "Approved change" line, instead of raising the square-foot price, shows the client exactly what changed and when they agreed to it.',
      ],
    },
    depositTips: {
      heading: 'Deposit tips for drywall jobs',
      paragraphs: [
        'Board, mud, tape and corner bead are usually delivered before the crew starts, so many drywall contractors ask for a deposit that covers materials when the client signs, and the balance when the finish is done. Some states limit how much a contractor can collect up front, so check your state’s rules.',
        'Write the deposit amount, what it covers, and when the balance is due in the estimate the client approves, and repeat it on the invoice so the math is easy to follow. On bigger jobs, a payment after hanging and the balance after finishing keeps both sides even.',
        'With PaidQuick Pro, an estimate can ask for a deposit the client approves from a link; once you confirm the deposit, it carries over to the invoice and the balance is already worked out.',
      ],
    },
    changeOrderTips: {
      heading: 'Change orders: hidden damage, extra rooms, a higher finish level',
      paragraphs: [
        'Drywall jobs change once the walls are open: the crew finds water-damaged or soft board, the client adds a closet or a ceiling, or asks for a smoother Level 5 finish than the estimate. Put a price for the likely extras in your estimate (per patch, per extra square foot, per finish level), and before you do the extra work, tell the client what it is and what it costs, and get a yes in writing, even a text.',
        'On the invoice, list it as its own line, for example "Approved change (Dec 7): cut out and patch water-damaged wall section", instead of raising the price of the original lines.',
        'With PaidQuick Pro you can send a change order from the estimate; the client approves or declines it from a link, and approved changes carry into the invoice.',
      ],
    },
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
