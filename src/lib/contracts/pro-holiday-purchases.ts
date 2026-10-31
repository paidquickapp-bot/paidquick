// @polsia:user-owned — admin report contract for one-time prepaid Pro year purchases.

import { z } from 'zod';
import { PRO_YEARLY_PREPAID_CHECKOUT_NAMES } from '@/lib/business/pro';

export const proHolidayPurchaseSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  // Purchases made before the permanent pricing keep their original label.
  offerLabel: z.enum(PRO_YEARLY_PREPAID_CHECKOUT_NAMES),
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
