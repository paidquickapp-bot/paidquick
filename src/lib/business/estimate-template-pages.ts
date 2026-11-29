// @polsia:user-owned — trade-specific PaidQuick Pro estimate templates.

export const estimateTemplatePages = {
  'lawn-care': {
    slug: 'lawn-care',
    trade: 'Lawn care',
    title: 'Lawn Care Estimate Template',
    description:
      'Outline lawn care visits, seasonal work, materials, and optional deposits with this editable estimate template for PaidQuick Pro.',
    intro:
      'Use this lawn care estimate outline to define the property, service frequency, and work included before a route or one-time project begins. List routine mowing separately from seasonal cleanup, planting, mulch, or other requested work so the client can review the scope.',
    items: [
      { label: 'Mowing and edging', example: 'Example: 4 visits × $45.00 = $180.00' },
      { label: 'Hedge trimming', example: 'Example: 1 service = $95.00' },
      {
        label: 'Mulch materials and placement',
        example: 'Example: 3 cubic yards × $60.00 = $180.00',
      },
    ],
    scope:
      'Name the property and covered dates, note the planned visit frequency, identify any materials, and explain what is excluded. Use the estimate notes for access instructions or customer-approved alternatives.',
  },
  'pressure-washing': {
    slug: 'pressure-washing',
    trade: 'Pressure washing',
    title: 'Pressure Washing Estimate Template',
    description:
      'Define surfaces, cleaning method, and optional deposits in this pressure washing estimate template for PaidQuick Pro.',
    intro:
      'Use this pressure washing estimate outline to name the surfaces and property areas included before scheduling. Separate the driveway, walkway, siding, patio, or fence when the job covers different materials or cleaning methods.',
    items: [
      { label: 'Driveway and walkway, 760 sq ft', example: 'Example: 760 sq ft × $0.25 = $190.00' },
      { label: 'House soft wash, 1-story siding', example: 'Example: 1 house = $300.00' },
      { label: 'Optional: oil and rust spot treatment', example: 'Example: 1 treatment = $35.00' },
    ],
    scope:
      'Identify the areas, approximate sizes, access needs, and any requested treatment. State whether moving furniture or rinsing nearby areas is included and list any exclusions clearly.',
  },
  painting: {
    slug: 'painting',
    trade: 'Painting',
    title: 'Painting Estimate Template',
    description:
      'Organize painting rooms, preparation, coats, and materials with this estimate template for PaidQuick Pro.',
    intro:
      'Use this painting estimate outline to connect the price to rooms, surfaces, preparation, and finish. Separate labor from paint and supplies when that makes the scope easier to approve, and identify each room or exterior area covered.',
    items: [
      { label: 'Room preparation and protection', example: 'Example: 1 phase = $325.00' },
      { label: 'Interior wall painting', example: 'Example: 2 rooms × $650.00 = $1,300.00' },
      { label: 'Paint and primer allowance', example: 'Example: 1 allowance = $280.00' },
    ],
    scope:
      'List the surfaces, number of coats, preparation tasks, finish assumptions, and any exclusions such as repairs or color changes. Reference an approved change separately if the scope moves.',
  },
  cleaning: {
    slug: 'cleaning',
    trade: 'Cleaning',
    title: 'Cleaning Estimate Template',
    description:
      'Set out rooms, cleaning level, add-ons, and optional deposits in this cleaning estimate template for PaidQuick Pro.',
    intro:
      'Use this cleaning estimate outline to describe the property, number of rooms, and cleaning level before a one-time or recurring visit. Put requested add-ons such as inside-oven cleaning, interior windows, or linen changes on their own lines.',
    items: [
      { label: 'Standard home cleaning', example: 'Example: 1 service = $175.00' },
      { label: 'Inside-oven add-on', example: 'Example: 1 add-on = $40.00' },
      { label: 'Interior window cleaning', example: 'Example: 6 windows × $12.00 = $72.00' },
    ],
    scope:
      'Name the property and service date, clarify which rooms are included, and note any condition or access assumptions. Keep requested extras and recurring visit frequency visible before the client approves.',
  },
} as const;

export type EstimateTemplateSlug = keyof typeof estimateTemplatePages;
export const estimateTemplateSlugs = Object.keys(estimateTemplatePages) as EstimateTemplateSlug[];

/** Optional upgraded sections for an estimate template page (Nov 2026). Rendered only when set. */
export type EstimateTemplateUpgrade = {
  metaTitle: string;
  h1: string;
  lead: string;
  description: string;
  pricing: { heading: string; items: { label: string; body: string }[] };
  workedExample: {
    heading: string;
    intro: string;
    lines: { description: string; quantity: string; rate: string; amount: string }[];
    total: string;
    notes: string;
    takeaways: string[];
  };
  freeOption: string;
  faq: { question: string; answer: string }[];
};

export const estimateTemplateUpgrades: Partial<
  Record<EstimateTemplateSlug, EstimateTemplateUpgrade>
> = {
  'pressure-washing': {
    metaTitle: 'Pressure Washing Estimate Template: Free Example + How to Price | PaidQuick',
    h1: 'Pressure Washing Estimate Template',
    lead: 'How to price a pressure washing estimate by square foot or by area, a worked $525 driveway and house wash example, and a way to send it for approval with an optional deposit.',
    description:
      'Pressure washing estimate template: price by square foot or by area, a worked $525 driveway + house wash example, what to include, and how to send it for approval with PaidQuick Pro.',
    pricing: {
      heading: 'How to price a pressure washing estimate',
      items: [
        {
          label: 'By square foot (flat surfaces)',
          body: 'Measure driveways, walkways and patios and multiply by your rate, for example 600 sq ft × $0.25. The math on the estimate shows the client how you got the number.',
        },
        {
          label: 'By area or by house (vertical surfaces)',
          body: 'Siding, decks and fences are easier to price as one amount per area or per house, based on stories and size. Name the sides or sections included.',
        },
        {
          label: 'Treatments and add-ons',
          body: 'Oil and rust spots, algae or mildew treatment, gutter brightening and sealing each go on their own line so the client can say yes or no to each one.',
        },
        {
          label: 'Minimum charge and exclusions',
          body: 'State your minimum service charge, what is not included (stains that may not fully lift, moving heavy furniture), and that water and power access are needed.',
        },
      ],
    },
    workedExample: {
      heading: 'Worked example: a $525 driveway and house wash estimate',
      intro:
        'Example estimate: a 600 sq ft driveway and the front walkway by the square foot, a soft wash of a 1-story house as one price, and an optional oil and rust spot treatment. No deposit is asked on a job this size.',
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
          description: 'Optional: oil and rust spot treatment (driveway)',
          quantity: '1',
          rate: '$35.00',
          amount: '$35.00',
        },
      ],
      total: '$525.00',
      notes:
        'Estimate valid for 30 days. Old oil stains may lighten but not fully lift. Needs an outdoor water spigot. Rain dates rescheduled at no charge.',
      takeaways: [
        'Sample numbers for the format only. Measure the job and use your own rates.',
        'Marking a line "Optional" lets the client approve the main job and decide on add-ons separately.',
        'When the job is done, the same lines become the invoice: see the pressure washing invoice template.',
      ],
    },
    freeOption:
      'Sending estimates for client approval is part of PaidQuick Pro (7-day free trial, no card). The invoice maker stays free: after the job, open the pressure washing invoice template and bill the same lines.',
    faq: [
      {
        question: 'What should a pressure washing estimate include?',
        answer:
          'The property address, each surface with its size or area, the cleaning method, any treatments, the price for each line, what is excluded, how long the estimate is valid, and any deposit you ask for.',
      },
      {
        question: 'Should I give the price per square foot or one total?',
        answer:
          'Show both when you can: the square-foot math on each flat surface and a total at the bottom. Clients compare quotes, and visible math makes yours easier to trust.',
      },
      {
        question: 'Do I need a deposit for a pressure washing job?',
        answer:
          'Usually not for a single-home driveway or house wash. A deposit makes more sense for commercial jobs or a deck clean followed by staining, where you buy materials and block a full day.',
      },
      {
        question: 'Can I send this estimate for free?',
        answer:
          'Estimates with client approval and optional deposits are a PaidQuick Pro feature, with a 7-day free trial and no card. The invoice you send after the job is free and unlimited.',
      },
    ],
  },
};
