// @polsia:user-owned — typed API response for website contact-form messages (Admin).
import { z } from 'zod';

export const contactMessageSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  message: z.string(),
  createdAt: z.string(),
});

export const contactMessageListSchema = z.object({
  items: z.array(contactMessageSchema),
  nextCursor: z.string().nullable(),
});

export type ContactMessage = z.infer<typeof contactMessageSchema>;
