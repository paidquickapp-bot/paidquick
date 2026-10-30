// @polsia:user-owned — admin report contract for Holiday one-time purchases.

import { z } from 'zod';

export const proHolidayPurchaseSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  offerLabel: z.literal('Holiday annual (one-time)'),
  paymentType: z.literal('one_time'),
  amountCents: z.literal(3900),
  paidAt: z.string().datetime(),
  accessEndsAt: z.string().datetime(),
  checkoutSessionId: z.string(),
});

export const proHolidayPurchaseReportSchema = z.object({
  items: z.array(proHolidayPurchaseSchema),
});

export type ProHolidayPurchase = z.infer<typeof proHolidayPurchaseSchema>;
