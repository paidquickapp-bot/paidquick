// @polsia:user-owned — minimal response for the current member's first Pro payment event.

import { z } from 'zod';

export const proSubscribeEventResponseSchema = z.object({
  eventId: z.number().int().positive().nullable(),
});

export type ProSubscribeEventResponse = z.infer<typeof proSubscribeEventResponseSchema>;
