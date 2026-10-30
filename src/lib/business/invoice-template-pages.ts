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
  | 'mobile-detailing';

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
};

export const invoiceTemplatePages: Record<InvoiceTemplateSlug, InvoiceTemplatePage> = {
  'lawn-care': {
    slug: 'lawn-care',
    trade: 'Lawn care',
    eyebrow: 'PaidQuick / trade template',
    title: 'Free Lawn Care Invoice Template | PaidQuick',
    description:
      'Create a clear lawn care invoice with service details, sample line items, payment terms, and a free PaidQuick invoice maker.',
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
          'Yes. List the covered dates or visits, the agreed frequency, and any approved extras so the recurring charge is easy to verify.',
      },
    ],
  },
  cleaning: {
    slug: 'cleaning',
    trade: 'Cleaning',
    eyebrow: 'PaidQuick / trade template',
    title: 'Free Cleaning Invoice Template | PaidQuick',
    description:
      'Build a professional cleaning invoice with room or service details, sample pricing line items, clear terms, and the free PaidQuick invoice maker.',
    intro:
      'A cleaning invoice is clearest when it connects the amount due to a specific property, service date, and scope of work. Start with your business and client details, invoice number, issue date, service address, and the date or period covered. Then itemize standard cleaning, deep cleaning, move-in or move-out work, add-on rooms, supplies, and approved extras. A short description such as “kitchen deep clean” or “three-bedroom turnover clean” gives the client more useful context than a single line labeled “cleaning.”',
    details: [
      'For recurring residential or commercial clients, show each visit or billing period and note the service frequency. If the price changes because of square footage, number of rooms, occupancy, or condition, mention the agreed basis in the notes.',
      'Separate labor from pass-through supplies when that distinction matters. List special requests such as inside-oven cleaning, interior windows, linen changes, trash removal, or excess-condition work only when they were requested or agreed to.',
    ],
    lineItems: [
      { label: 'Standard home cleaning', example: '1 service × $165.00 = $165.00' },
      { label: 'Inside-oven add-on', example: '1 add-on × $35.00 = $35.00' },
      { label: 'Move-out deep clean', example: '1 service × $325.00 = $325.00' },
      { label: 'Cleaning supplies', example: '1 bundle × $18.00 = $18.00' },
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
    ],
  },
  painting: {
    slug: 'painting',
    trade: 'Painting',
    eyebrow: 'PaidQuick / trade template',
    title: 'Free Painting Invoice Template | PaidQuick',
    description:
      'Create a detailed painting invoice with scope, rooms, sample line items, payment terms, and a free PaidQuick invoice maker.',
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
    ],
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
      'Create a handyman invoice with clear repair descriptions, Florida sample price ranges, payment terms, and the free PaidQuick invoice maker.',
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
    ],
    relatedTrades: ['plumbing', 'painting'],
    priceContext:
      'Illustrative Florida examples only. Local labor, access, repair scope, materials, and licensing requirements change the final quote; replace these ranges with your own agreed prices.',
  },
  landscaping: {
    slug: 'landscaping',
    trade: 'Landscaping',
    eyebrow: 'PaidQuick / trade template',
    title: 'Free Landscaping Invoice Template | PaidQuick',
    description:
      'Make a landscaping invoice with service-area details, Florida sample price ranges, clear payment terms, and a free PaidQuick invoice maker.',
    intro:
      'A landscaping invoice should show which outdoor areas were serviced and whether the work was recurring maintenance or a one-time project. Include the property address, service date, and billing period, then separate routine care from planting, mulch, edging, or cleanup. That makes each visit and any approved add-on easier to identify.',
    details: [
      'For a project, describe the bed, planting area, or other location and list quantities for plants, mulch, soil, and disposal separately when useful. For a route account, show the dates or number of visits included in the invoice.',
      'Note weather-related rescheduling or customer-approved changes in the work description. Include your business and client details, invoice number, due date, subtotal, applicable tax, and total.',
    ],
    lineItems: [
      { label: 'Weekly lawn visit', example: 'Example range: 1 visit × $35–$65' },
      { label: 'Hedge trimming', example: 'Example range: 1 service × $55–$140' },
      { label: 'Mulch installation', example: 'Example range: 1 cubic yard × $45–$75' },
      { label: 'Seasonal bed cleanup', example: 'Example range: 1 service × $150–$350' },
    ],
    terms:
      'For routine maintenance, identify the service dates and whether payment is due after each visit or by the end of the billing period. For a one-time landscape project, use the milestones and due dates in your written agreement. Show your own Venmo, Cash App, PayPal, or Zelle payment instructions only if you accept that method.',
    faq: [
      {
        question: 'What should a landscaping invoice include?',
        answer:
          'Include the property, dates or billing period, work areas, service frequency, approved extras, and any materials billed separately.',
      },
      {
        question: 'How do I invoice a recurring maintenance route?',
        answer:
          'List the covered visit dates or count, the agreed service frequency, and any additional work approved during the period.',
      },
    ],
    relatedTrades: ['lawn-care', 'pool-cleaning'],
    priceContext:
      'Illustrative Florida examples only. Yard size, access, season, materials, and city can change a quote; use your own agreed prices on a real invoice.',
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
};

export const invoiceTemplateSlugs = Object.keys(invoiceTemplatePages) as InvoiceTemplateSlug[];
