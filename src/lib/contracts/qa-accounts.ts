// @polsia:user-owned — REST contract for admin-managed QA accounts.
import { z } from 'zod';

export const qaUserKindSchema = z.enum(['free_user', 'pro_business']);

export const qaAccountCreateSchema = z.discriminatedUnion('kind', [
  z
    .object({
      kind: z.literal('free_user'),
      name: z.string().trim().min(1).max(80),
    })
    .strict(),
  z
    .object({
      kind: z.literal('pro_business'),
      name: z.string().trim().min(1).max(80),
    })
    .strict(),
  z
    .object({
      kind: z.literal('client'),
      ownerUserId: z.string().min(1),
      name: z.string().trim().min(1).max(80),
      company: z.string().trim().max(100).optional(),
    })
    .strict(),
]);

const qaUserAccountFields = {
  id: z.string(),
  userId: z.string(),
  name: z.string(),
  email: z.string(),
  createdAt: z.string(),
};

export const qaFreeUserAccountSchema = z.object({
  ...qaUserAccountFields,
  kind: z.literal('free_user'),
});

export const qaProBusinessAccountSchema = z.object({
  ...qaUserAccountFields,
  kind: z.literal('pro_business'),
});

export const qaClientAccountSchema = z.object({
  id: z.string(),
  savedClientId: z.string(),
  ownerUserId: z.string(),
  ownerName: z.string(),
  kind: z.literal('client'),
  name: z.string(),
  company: z.string().nullable(),
  email: z.string().nullable(),
  createdAt: z.string(),
});

export const qaAccountSchema = z.discriminatedUnion('kind', [
  qaFreeUserAccountSchema,
  qaProBusinessAccountSchema,
  qaClientAccountSchema,
]);

export const qaAccountListSchema = z.object({
  accounts: z.array(qaAccountSchema),
});

export const qaAccountCreateResponseSchema = z.object({
  account: qaAccountSchema,
});

export const qaAccountCleanupResponseSchema = z.object({
  deletedUsers: z.number().int().nonnegative(),
  deletedClients: z.number().int().nonnegative(),
});

export const qaUserIdSchema = z.object({ userId: z.string().min(1) }).strict();

export type QaAccountCreate = z.infer<typeof qaAccountCreateSchema>;
export type QaAccount = z.infer<typeof qaAccountSchema>;
