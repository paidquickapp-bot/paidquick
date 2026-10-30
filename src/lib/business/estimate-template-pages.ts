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
      { label: 'Driveway surface cleaning', example: 'Example: 1 service = $185.00' },
      { label: 'Patio and walkway', example: 'Example: 1 service = $145.00' },
      { label: 'Agreed treatment or supplies', example: 'Example: 1 allowance = $55.00' },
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
