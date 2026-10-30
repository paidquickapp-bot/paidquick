// @polsia:user-owned — typed admin marketing-contact CSV export contract.

import { z } from 'zod';

export const marketingContactExportSchema = z.object({
  filename: z.string().min(1),
  csv: z.string(),
  records: z.number().int().nonnegative(),
});

export type MarketingContactExport = z.infer<typeof marketingContactExportSchema>;
