// @polsia:user-owned — shared client/server contract for Phase 0 telemetry.

import { z } from 'zod';

export const PRODUCT_EVENT_NAMES = [
  'page_view',
  'visitor_seen',
  'visitor_session_started',
  'invoice_started',
  'preview',
  'email_entered',
  'email_verified',
  'invoice_created',
  'email_submitted',
  'pdf_delivered',
  'pdf_downloaded',
  'budget_saved',
  'signup',
  'trial_started',
  'trial_converted',
  'pro',
  'invoice_sent',
  'invoice_paid',
  'reminder_sent',
  'download_blocked',
  'download_with_defaults',
  'pdf_generated',
  'signup_prompt_shown',
  'signup_prompt_clicked',
  'signup_prompt_dismissed',
  'sample_pdf_opened',
] as const;

export const productEventNameSchema = z.enum(PRODUCT_EVENT_NAMES);

// Lifecycle events are recorded by trusted server transitions only. This
// allowlist is the contract for browser-originated telemetry.
export const PRODUCT_EVENT_BROWSER_NAMES = [
  'page_view',
  'visitor_session_started',
  'invoice_started',
  'preview',
  'email_entered',
  'pdf_downloaded',
  'budget_saved',
  'download_blocked',
  'download_with_defaults',
  'signup_prompt_shown',
  'signup_prompt_clicked',
  'signup_prompt_dismissed',
  'sample_pdf_opened',
] as const;

export const productEventBrowserNameSchema = z.enum(PRODUCT_EVENT_BROWSER_NAMES);

const safeMetadataValueSchema = z.union([z.string().max(256), z.number().finite(), z.boolean()]);

export const productEventMetadataSchema = z
  .record(z.string().regex(/^[a-z][a-z0-9_]{0,31}$/), safeMetadataValueSchema)
  .refine((metadata) => Object.keys(metadata).length <= 16, 'Too much event metadata')
  .refine(
    (metadata) =>
      Object.keys(metadata).every((key) =>
        /^(surface|source|variant|reason|status|invoice_id|account_id|landing_path|referrer|utm_source|utm_medium|utm_campaign|utm_content|utm_term|ttclid|fbclid|gclid|gbraid|wbraid|attribution_verified|attribution_method)$/.test(
          key,
        ),
      ),
    'Unsupported event metadata key',
  )
  .refine(
    (metadata) =>
      Object.values(metadata).every(
        (value) => typeof value !== 'string' || !/\S+@\S+\.\S+/.test(value),
      ),
    'Personal contact values are not allowed in event metadata',
  );

export const productEventRequestSchema = z
  .object({
    event: productEventNameSchema,
    visitorId: z
      .string()
      .regex(/^[A-Za-z0-9_-]{8,128}$/)
      .optional(),
    dedupeHint: z
      .string()
      .regex(/^[A-Za-z0-9_.:-]{1,128}$/)
      .optional(),
    metadata: productEventMetadataSchema.optional(),
  })
  .strict()
  .superRefine((input, context) => {
    if (input.event === 'visitor_seen' && !input.visitorId) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['visitorId'],
        message: 'visitorId is required for visitor_seen',
      });
    }
  });

export const productEventBrowserRequestSchema = z
  .object({
    event: productEventBrowserNameSchema,
    visitorId: z
      .string()
      .regex(/^[A-Za-z0-9_-]{8,128}$/)
      .optional(),
    dedupeHint: z
      .string()
      .regex(/^[A-Za-z0-9_.:-]{1,128}$/)
      .optional(),
    metadata: productEventMetadataSchema.optional(),
  })
  .strict()
  .superRefine((input, context) => {
    if (input.event === 'visitor_session_started' && !input.visitorId) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['visitorId'],
        message: 'visitorId is required for visitor_session_started',
      });
    }
  });

export const productEventAcceptedSchema = z.object({
  accepted: z.literal(true),
  event: productEventNameSchema,
});

export const productEventCountsSchema = z.object({
  page_view: z.number().int().nonnegative(),
  visitor_session_started: z.number().int().nonnegative(),
  invoice_started: z.number().int().nonnegative(),
  preview: z.number().int().nonnegative(),
  email_entered: z.number().int().nonnegative(),
  email_verified: z.number().int().nonnegative(),
  invoice_created: z.number().int().nonnegative(),
  email_submitted: z.number().int().nonnegative(),
  pdf_delivered: z.number().int().nonnegative(),
  pdf_downloaded: z.number().int().nonnegative(),
  budget_saved: z.number().int().nonnegative(),
  signup: z.number().int().nonnegative(),
  trial_started: z.number().int().nonnegative(),
  trial_converted: z.number().int().nonnegative(),
  pro: z.number().int().nonnegative(),
  invoice_sent: z.number().int().nonnegative(),
  invoice_paid: z.number().int().nonnegative(),
  reminder_sent: z.number().int().nonnegative(),
  /** Download pressed with required fields missing (once per browser session). */
  download_blocked: z.number().int().nonnegative(),
  /** E12: Download went through with a default (empty client name -> "Client", example price kept). */
  download_with_defaults: z.number().int().nonnegative(),
  /** Server count: a free or account invoice PDF was generated and returned (ad-blocker proof). */
  pdf_generated: z.number().int().nonnegative(),
  /** After-download sign-up prompt (once per browser session): shown, button clicked, dismissed. */
  signup_prompt_shown: z.number().int().nonnegative(),
  signup_prompt_clicked: z.number().int().nonnegative(),
  signup_prompt_dismissed: z.number().int().nonnegative(),
  /** "See a sample PDF" opened from an empty or half-filled free invoice form. */
  sample_pdf_opened: z.number().int().nonnegative(),
});

export const productEventDailySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  counts: productEventCountsSchema,
});

export const productFunnelStageSchema = z.enum([
  'visit',
  'invoice_started',
  'preview',
  'pdf_downloaded',
  'email_entered',
  'email_verified',
  'pdf_delivered',
  'signup',
  'account_verified',
  'trial_started',
  'pro',
]);

export const productFunnelStepSchema = z.object({
  stage: productFunnelStageSchema,
  label: z.string().min(1).max(40),
  count: z.number().int().nonnegative(),
});

/** The one funnel William tracks: visit -> invoice started -> PDF -> sign-up -> trial -> paid. */
export const mainFunnelStageSchema = z.enum([
  'visit',
  'invoice_started',
  'pdf_downloaded',
  'signup',
  'trial_started',
  'paid',
]);

export const mainFunnelStepSchema = z.object({
  stage: mainFunnelStageSchema,
  label: z.string().min(1).max(40),
  count: z.number().int().nonnegative(),
});

const pageStatSchema = z.object({
  views: z.number().int().nonnegative(),
  visitors: z.number().int().nonnegative(),
});

/** Page views by landing page, language (English vs Spanish /es pages) and traffic source. */
export const productPageReportSchema = z.object({
  languages: z.object({ en: pageStatSchema, es: pageStatSchema }),
  top: z.array(pageStatSchema.extend({ path: z.string(), language: z.enum(['en', 'es']) })),
  sources: z.array(
    pageStatSchema.extend({
      source: z.string(),
      spanishViews: z.number().int().nonnegative(),
      spanishVisitors: z.number().int().nonnegative(),
    }),
  ),
});

/** One row of the first-touch source funnel (each person counts once, in their first known source). */
export const sourceFunnelRowSchema = z.object({
  source: z.string(),
  utmSource: z.string().nullable(),
  utmMedium: z.string().nullable(),
  utmCampaign: z.string().nullable(),
  visitors: z.number().int().nonnegative(),
  invoiceStarted: z.number().int().nonnegative(),
  pdfDownloaded: z.number().int().nonnegative(),
  signups: z.number().int().nonnegative(),
  trials: z.number().int().nonnegative(),
});

export const productEventReportSchema = z.object({
  range: z.object({
    from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    timeZone: z.enum(['UTC', 'America/New_York']),
  }),
  daily: z.array(productEventDailySchema),
  funnel: z.array(productFunnelStepSchema).length(11),
  mainFunnel: z.array(mainFunnelStepSchema).length(6).optional(),
  pages: productPageReportSchema.optional(),
  /** Visit -> invoice started -> PDF -> sign-up -> trial by first-touch source / utm tags. */
  sourceFunnel: z.array(sourceFunnelRowSchema).optional(),
  /** Why Download was blocked: reason code (client, description, price, example_price…) -> sessions. */
  blockedReasons: z.record(z.string(), z.number().int().nonnegative()).optional(),
});

export type ProductEventName = z.infer<typeof productEventNameSchema>;
export type ProductEventBrowserName = z.infer<typeof productEventBrowserNameSchema>;
export type ProductEventRequest = z.infer<typeof productEventRequestSchema>;
export type ProductEventBrowserRequest = z.infer<typeof productEventBrowserRequestSchema>;
export type ProductEventAccepted = z.infer<typeof productEventAcceptedSchema>;
export type ProductEventCounts = z.infer<typeof productEventCountsSchema>;
export type ProductEventDaily = z.infer<typeof productEventDailySchema>;
export type ProductFunnelStep = z.infer<typeof productFunnelStepSchema>;
export type MainFunnelStep = z.infer<typeof mainFunnelStepSchema>;
export type ProductEventReport = z.infer<typeof productEventReportSchema>;
export type ProductPageReport = z.infer<typeof productPageReportSchema>;
export type SourceFunnelRow = z.infer<typeof sourceFunnelRowSchema>;
